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

export const useMyProducts = (farmerPhone: string) => {
  return useQuery({
    queryKey: ['products', 'my', farmerPhone],
    queryFn: () => api.getMyProducts(farmerPhone),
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

export const useFarmerProducts = (farmerPhone: string) => {
  return useQuery({
    queryKey: ['products', 'farmer', farmerPhone],
    queryFn: () => api.getProductsByFarmer(farmerPhone),
    staleTime: STALE_TIME,
  });
};

// Mutations
export const useAddProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: any) => api.submitProduct(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};

export const useToggleProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.toggleProductStatus(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
};
