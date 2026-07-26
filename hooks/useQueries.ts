import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';

const STALE_TIME = 5 * 60 * 1000; // 5 minutes

export const useWeather = (lat: number, lon: number) => {
  return useQuery({
    queryKey: ['weather', lat, lon],
    queryFn: () => api.getWeather(lat, lon),
    staleTime: STALE_TIME,
  });
};

export const useNews = () => {
  return useQuery({
    queryKey: ['news'],
    queryFn: () => api.getNews(),
    staleTime: STALE_TIME,
  });
};

export const useSubsidies = () => {
  return useQuery({
    queryKey: ['subsidies'],
    queryFn: () => api.getSubsidies(),
    staleTime: STALE_TIME,
  });
};

export const useProducts = () => {
  return useQuery({
    queryKey: ['products'],
    queryFn: () => api.getProducts(),
    staleTime: STALE_TIME,
  });
};

export const useMyProducts = (farmerId: string) => {
  return useQuery({
    queryKey: ['products', 'my', farmerId],
    queryFn: () => api.getMyProducts(farmerId),
    staleTime: STALE_TIME,
  });
};

export const useFarmers = () => {
  return useQuery({
    queryKey: ['farmers'],
    queryFn: () => api.getFarmers(),
    staleTime: STALE_TIME,
  });
};

export const useFarmerDetail = (id: string) => {
  return useQuery({
    queryKey: ['farmer', id],
    queryFn: () => api.getFarmerById(id),
    staleTime: STALE_TIME,
  });
};

export const useFarmerProducts = (farmerId: string) => {
  return useQuery({
    queryKey: ['products', 'farmer', farmerId],
    queryFn: () => api.getProductsByFarmer(farmerId),
    staleTime: STALE_TIME,
  });
};

// Returns only farmers that have been geocoded (latitude + longitude not null)
// Used by the OSM Map View screen
export const useFarmersWithLocation = () => {
  return useQuery({
    queryKey: ['farmers', 'with-location'],
    queryFn: async () => {
      const all = await api.getFarmers();
      return all.filter(
        (f: any) => f.latitude != null && f.longitude != null
      );
    },
    staleTime: STALE_TIME,
  });
};

// Mutations
export const useAddProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ data, requestingFarmerId }: { data: any; requestingFarmerId?: string }) => 
      api.submitProduct(data, requestingFarmerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, requestingFarmerId }: { id: string; requestingFarmerId?: string }) => 
      api.deleteProduct(id, requestingFarmerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useToggleProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, requestingFarmerId }: { id: string; requestingFarmerId?: string }) => 
      api.toggleProductStatus(id, requestingFarmerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};
