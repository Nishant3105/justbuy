import { useMutation } from "@tanstack/react-query";
import axios from "../utils/axios";

export interface Query{
    contactname: string,
    email: string,
    query: string
}

interface Resp{
  status: string,
  message: string,
}

export const useContactUsQuery = () => {
  return useMutation({
    mutationFn: async (queryData: Query) => {
      const response = await axios.post(
        "/api/admin/analytics/create-query",
        queryData
      );

      return response.data;
    },
  });
};