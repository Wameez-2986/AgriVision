export interface HistogramBins {
  r: number[];
  g: number[];
  b: number[];
}

export interface KMeansClusterSummary {
  vegetation: number;
  water: number;
  bare_soil: number;
  shadow: number;
  cloud_or_bright_soil: number;
}

export interface ImageAnalysisResult {
  pctHealthy: number;
  pctStressed: number;
  pctBare: number;
  pctWater: number;
  avgVari: number;
  textureScore: number;
  confidence: number;
  blobCount: number;
  clusterShares?: KMeansClusterSummary;
  histogram?: HistogramBins;
  heatMapDataUrl?: string;
  segDataUrl?: string;
  edgeDataUrl?: string;
}

/**
 * Returns HTML payload for the off-screen Canvas worker that runs
 * the exact client-side pixel analysis from AgriVision-AI:
 * - Median noise reduction (3x3 window)
 * - VARI heatmap (Green - Red)/(Green + Red - Blue)
 * - 256-bin RGB channel histogram
 * - Sobel 3x3 convolution edge/texture scoring
 * - Unsupervised k-Means clustering (k=4) with variance-ratio confidence
 * - Canopy clump blob detection (flood-fill BFS)
 */
export function getHeadlessAnalyzerHtml(): string {
  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"/></head>
<body style="margin:0;padding:0;background:transparent;">
<script>
window.addEventListener('message', function(e){ handleMsg(e.data); });
document.addEventListener('message', function(e){ handleMsg(e.data); });

function handleMsg(raw) {
  try {
    var data = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (data && data.type === 'ANALYZE' && data.base64) {
      processImage(data.base64, data.noiseReduce || false);
    }
  } catch(err) {
    sendBack({ type: 'ERROR', message: err.message });
  }
}

function sendBack(obj) {
  var str = JSON.stringify(obj);
  if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
    window.ReactNativeWebView.postMessage(str);
  }
}

function processImage(base64Uri, noiseReduce) {
  var img = new Image();
  img.onload = function() {
    try {
      var maxW = 400;
      var scale = Math.min(1, maxW / img.width);
      var w = Math.round(img.width * scale);
      var h = Math.round(img.height * scale);

      var canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);

      var imgData = ctx.getImageData(0, 0, w, h);
      var d = imgData.data;
      var n = w * h;

      // 1. Median filter if requested
      if (noiseReduce) {
        imgData = applyMedian3x3(imgData, w, h);
        d = imgData.data;
      }

      // 2. VARI Heatmap
      var heatCanvas = document.createElement('canvas');
      heatCanvas.width = w; heatCanvas.height = h;
      var hctx = heatCanvas.getContext('2d');
      var heatOut = hctx.createImageData(w, h);
      var ho = heatOut.data;

      var healthy = 0, stressed = 0, bare = 0, water = 0, variSum = 0;
      for (var i = 0; i < d.length; i += 4) {
        var r = d[i], g = d[i+1], b = d[i+2];
        var max = Math.max(r, g, b), min = Math.min(r, g, b);
        var sat = max === 0 ? 0 : (max - min) / max;
        var vari = (g - r) / (g + r - b + 0.0001);
        variSum += vari;

        var col;
        if (sat < 0.12 && (r + g + b) / 3 > 150) {
          col = [200, 200, 200];
        } else if (b > r && b > g && sat > 0.15) {
          water++; col = [60, 120, 220];
        } else if (vari > 0.1) {
          healthy++; col = [30, 150, 60];
        } else if (vari > -0.05) {
          stressed++; col = [220, 170, 40];
        } else {
          bare++; col = [150, 90, 50];
        }
        ho[i] = col[0]; ho[i+1] = col[1]; ho[i+2] = col[2]; ho[i+3] = 230;
      }
      hctx.putImageData(heatOut, 0, 0);

      // 3. Histogram (256 bins)
      var bins = { r: new Array(256).fill(0), g: new Array(256).fill(0), b: new Array(256).fill(0) };
      for (var i = 0; i < d.length; i += 4) {
        bins.r[d[i]]++; bins.g[d[i+1]]++; bins.b[d[i+2]]++;
      }

      // 4. Sobel Edge / Texture Score
      var gray = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        gray[i] = 0.299 * d[i*4] + 0.587 * d[i*4+1] + 0.114 * d[i*4+2];
      }
      var gx = [-1,0,1,-2,0,2,-1,0,1], gy = [-1,-2,-1,0,0,0,1,2,1];
      var edgeSum = 0, edgeCount = 0;
      var edgeCanvas = document.createElement('canvas');
      edgeCanvas.width = w; edgeCanvas.height = h;
      var ectx = edgeCanvas.getContext('2d');
      var edgeOut = ectx.createImageData(w, h);

      for (var y = 1; y < h - 1; y++) {
        for (var x = 1; x < w - 1; x++) {
          var sx = 0, sy = 0, k = 0;
          for (var dy = -1; dy <= 1; dy++) {
            for (var dx = -1; dx <= 1; dx++) {
              var v = gray[(y + dy) * w + (x + dx)];
              sx += v * gx[k]; sy += v * gy[k]; k++;
            }
          }
          var mag = Math.min(255, Math.sqrt(sx*sx + sy*sy));
          var idx = (y * w + x) * 4;
          edgeOut.data[idx] = mag; edgeOut.data[idx+1] = mag; edgeOut.data[idx+2] = mag; edgeOut.data[idx+3] = 255;
          edgeSum += mag; edgeCount++;
        }
      }
      ectx.putImageData(edgeOut, 0, 0);
      var textureScore = edgeCount > 0 ? (edgeSum / edgeCount) / 255 * 100 : 0;

      // 5. k-Means Clustering (k=4)
      var km = runKMeans(d, n, 4);

      // 6. Canopy Clump Count (Connected Components)
      var blobCount = countCanopyBlobs(km.assign, km.labels, w, h);

      // Render segmentation canvas
      var segCanvas = document.createElement('canvas');
      segCanvas.width = w; segCanvas.height = h;
      var sctx = segCanvas.getContext('2d');
      var segOut = sctx.createImageData(w, h);
      var palette = {
        vegetation: [30, 150, 60],
        water: [60, 120, 220],
        bare_soil: [150, 90, 50],
        shadow: [60, 60, 60],
        cloud_or_bright_soil: [210, 210, 190]
      };
      for (var i = 0; i < n; i++) {
        var label = km.labels[km.assign[i]];
        var col = palette[label] || [128, 128, 128];
        segOut.data[i*4] = col[0]; segOut.data[i*4+1] = col[1]; segOut.data[i*4+2] = col[2]; segOut.data[i*4+3] = 230;
      }
      sctx.putImageData(segOut, 0, 0);

      sendBack({
        type: 'SUCCESS',
        result: {
          pctHealthy: Number((healthy / n * 100).toFixed(1)),
          pctStressed: Number((stressed / n * 100).toFixed(1)),
          pctBare: Number((bare / n * 100).toFixed(1)),
          pctWater: Number((water / n * 100).toFixed(1)),
          avgVari: Number((variSum / n).toFixed(3)),
          textureScore: Number(textureScore.toFixed(1)),
          confidence: Number(km.confidence.toFixed(0)),
          blobCount: blobCount,
          clusterShares: km.labelPct,
          histogram: bins,
          heatMapDataUrl: heatCanvas.toDataURL('image/png'),
          segDataUrl: segCanvas.toDataURL('image/png'),
          edgeDataUrl: edgeCanvas.toDataURL('image/png')
        }
      });
    } catch(err) {
      sendBack({ type: 'ERROR', message: err.message });
    }
  };
  img.onerror = function() {
    sendBack({ type: 'ERROR', message: 'Failed to load image for processing.' });
  };
  img.src = base64Uri;
}

function runKMeans(d, n, k) {
  var pixels = new Array(n);
  for (var i = 0; i < n; i++) {
    pixels[i] = [d[i*4], d[i*4+1], d[i*4+2]];
  }
  var centroids = [];
  for (var c = 0; c < k; c++) {
    centroids.push(pixels[Math.floor(c * n / k)].slice());
  }
  var assign = new Int32Array(n);
  for (var iter = 0; iter < 8; iter++) {
    for (var i = 0; i < n; i++) {
      var best = 0, bestD = Infinity;
      for (var c = 0; c < k; c++) {
        var dr = pixels[i][0] - centroids[c][0];
        var dg = pixels[i][1] - centroids[c][1];
        var db = pixels[i][2] - centroids[c][2];
        var dist = dr*dr + dg*dg + db*db;
        if (dist < bestD) { bestD = dist; best = c; }
      }
      assign[i] = best;
    }
    var sums = Array.from({length: k}, function() { return [0,0,0,0]; });
    for (var i = 0; i < n; i++) {
      var cl = assign[i];
      sums[cl][0] += pixels[i][0]; sums[cl][1] += pixels[i][1]; sums[cl][2] += pixels[i][2]; sums[cl][3]++;
    }
    centroids = sums.map(function(s) {
      return s[3] > 0 ? [s[0]/s[3], s[1]/s[3], s[2]/s[3]] : [0,0,0];
    });
  }

  var counts = new Array(k).fill(0);
  for (var i = 0; i < n; i++) counts[assign[i]]++;

  var labels = centroids.map(function(c) {
    var r = c[0], g = c[1], b = c[2];
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var sat = max === 0 ? 0 : (max - min) / max;
    var bright = (r + g + b) / 3;
    if (sat < 0.12 && bright > 170) return 'cloud_or_bright_soil';
    if (sat < 0.12 && bright < 70) return 'shadow';
    if (b > r && b > g) return 'water';
    if (g > r && g > b) return 'vegetation';
    return 'bare_soil';
  });

  var labelPct = { vegetation: 0, water: 0, bare_soil: 0, shadow: 0, cloud_or_bright_soil: 0 };
  labels.forEach(function(lab, c) {
    labelPct[lab] = Number(((labelPct[lab] || 0) + counts[c] / n * 100).toFixed(1));
  });

  // Between-cluster variance confidence
  var grandMean = [0,0,0];
  for (var i = 0; i < n; i++) {
    grandMean[0] += pixels[i][0]; grandMean[1] += pixels[i][1]; grandMean[2] += pixels[i][2];
  }
  grandMean[0] /= n; grandMean[1] /= n; grandMean[2] /= n;

  var totalVar = 0, betweenVar = 0;
  for (var i = 0; i < n; i++) {
    var dr = pixels[i][0] - grandMean[0], dg = pixels[i][1] - grandMean[1], db = pixels[i][2] - grandMean[2];
    totalVar += dr*dr + dg*dg + db*db;
  }
  for (var c = 0; c < k; c++) {
    var dr = centroids[c][0] - grandMean[0], dg = centroids[c][1] - grandMean[1], db = centroids[c][2] - grandMean[2];
    betweenVar += counts[c] * (dr*dr + dg*dg + db*db);
  }
  var confidence = totalVar > 0 ? Math.min(99, (betweenVar / totalVar) * 100) : 50;

  return { assign: assign, labels: labels, labelPct: labelPct, confidence: confidence };
}

function countCanopyBlobs(assign, labels, w, h) {
  var n = w * h;
  var isVeg = new Uint8Array(n);
  for (var i = 0; i < n; i++) {
    isVeg[i] = labels[assign[i]] === 'vegetation' ? 1 : 0;
  }
  var visited = new Uint8Array(n);
  var blobCount = 0;
  var minBlobPixels = Math.max(9, Math.floor(n * 0.0008));
  var stack = [];

  for (var start = 0; start < n; start++) {
    if (!isVeg[start] || visited[start]) continue;
    stack.length = 0; stack.push(start); visited[start] = 1;
    var size = 0;
    while (stack.length) {
      var p = stack.pop(); size++;
      var px = p % w;
      var neigh = [p - 1, p + 1, p - w, p + w];
      for (var j = 0; j < 4; j++) {
        var q = neigh[j];
        if (q < 0 || q >= n) continue;
        var qx = q % w;
        if (Math.abs(qx - px) > 1) continue;
        if (!visited[q] && isVeg[q]) {
          visited[q] = 1;
          stack.push(q);
        }
      }
    }
    if (size >= minBlobPixels) blobCount++;
  }
  return blobCount;
}

function applyMedian3x3(imgData, w, h) {
  var d = imgData.data;
  var out = new Uint8ClampedArray(d.length);
  var win = [];
  for (var y = 0; y < h; y++) {
    for (var x = 0; x < w; x++) {
      for (var c = 0; c < 3; c++) {
        win.length = 0;
        for (var dy = -1; dy <= 1; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            var yy = Math.min(h - 1, Math.max(0, y + dy));
            var xx = Math.min(w - 1, Math.max(0, x + dx));
            win.push(d[(yy * w + xx) * 4 + c]);
          }
        }
        win.sort(function(a, b) { return a - b; });
        out[(y * w + x) * 4 + c] = win[4];
      }
      out[(y * w + x) * 4 + 3] = d[(y * w + x) * 4 + 3];
    }
  }
  return new ImageData(out, w, h);
}
</script>
</body>
</html>`;
}
