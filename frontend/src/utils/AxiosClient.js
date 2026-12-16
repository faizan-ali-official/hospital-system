import axios from "axios";

export const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_BASE_URI || "",
  timeout: 25000,
});

axiosClient.interceptors.request.use(
  (config) => {
    if (!config.url?.includes("/login")) {
      const accessToken = localStorage.getItem("accessToken");
      if (accessToken) {
        config.headers.Authorization = `Bearer ${accessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

const MAX_GET_RETRIES = 2;

axiosClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const config = error?.config;
    const status = error?.response?.status;
    const isLoginReq = config?.url?.includes("/login");

    if (!isLoginReq && (status === 401 || status === 403)) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:unauthorized"));
      return Promise.reject(error);
    }

    const isGet = (config?.method || "").toLowerCase() === "get";
    const isTransient =
      !error?.response ||
      error?.code === "ECONNABORTED" ||
      status === 502 ||
      status === 503 ||
      status === 504;

    if (config && isGet && isTransient) {
      config.__retryCount = config.__retryCount || 0;
      if (config.__retryCount < MAX_GET_RETRIES) {
        config.__retryCount += 1;
        const delay = 800 * config.__retryCount;
        await new Promise((resolve) => setTimeout(resolve, delay));
        return axiosClient(config);
      }
    }

    return Promise.reject(error);
  }
);
