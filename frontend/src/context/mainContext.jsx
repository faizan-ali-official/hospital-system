import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Loader from "../components/loader/loader";
import { axiosClient } from "../utils/AxiosClient";
import { toast } from "react-toastify";

const mainContext = createContext({
  user: null,
  allUsers: [],
  doctors: [],
  allSlips: [],
  feesTypes: [],
  services: [],
  discounts: [],
  communityCard: [],
  deleteSlips: [],
  sidebarMobileOpen: false,
  setSidebarMobileOpen: () => {},
  theme: "light",
  setTheme: () => {},
  resourceLoading: {},
  setAllSlips: () => {},
  setDoctors: () => {},
  setAllUsers: () => {},
  setFeesTypes: () => {},
  setServices: () => {},
  setDiscounts: () => {},
  setCommunityCard: () => {},
  setDeleteSlips: () => {},
  fetchUserProfile: () => {},
  logOutHandler: () => {},
  fetchUsers: () => {},
  fetchDoctors: () => {},
  fetchSlips: () => {},
  fetchFees: () => {},
  fetchServices: () => {},
  fetchDiscounts: () => {},
  fetchCommunityCards: () => {},
  fetchDeletedSlips: () => {},
});

export const useMainContext = () => useContext(mainContext);

export const MainContextProvider = ({ children }) => {
  const today = useMemo(() => new Date(), []);

  const [user, setUser] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [allSlips, setAllSlips] = useState([]);
  const [deleteSlips, setDeleteSlips] = useState([]);
  const [services, setServices] = useState([]);
  const [discounts, setDiscounts] = useState([]);
  const [communityCard, setCommunityCard] = useState([]);
  const [feesTypes, setFeesTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resourceLoading, setResourceLoading] = useState({});
  const [sidebarMobileOpen, setSidebarMobileOpen] = useState(false);
  const [theme, setThemeState] = useState(() => {
    if (typeof window === "undefined") return "light";
    return localStorage.getItem("theme") || "light";
  });

  const setTheme = useCallback((value) => {
    setThemeState(value);
    localStorage.setItem("theme", value);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("dark", value === "dark");
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  const navigate = useNavigate();
  const loadedRef = useRef({});
  const inFlightRef = useRef({});

  const fetchResource = useCallback(async (key, requestFn, setter, force = false) => {
    if (!localStorage.getItem("accessToken")) return null;
    if (!force && loadedRef.current[key]) return null;
    if (inFlightRef.current[key]) return inFlightRef.current[key];

    setResourceLoading((prev) => ({ ...prev, [key]: true }));
    const promise = (async () => {
      try {
        const res = await requestFn();
        setter(res?.data ?? []);
        loadedRef.current[key] = true;
        return res?.data;
      } catch (err) {
        const status = err?.response?.status;
        if (status !== 401 && status !== 403) {
          toast.error(
            err?.code === "ECONNABORTED"
              ? "Slow connection: request timed out. Please try again."
              : err?.response?.data?.message || `Failed to load ${key}.`
          );
        }
        return null;
      } finally {
        delete inFlightRef.current[key];
        setResourceLoading((prev) => ({ ...prev, [key]: false }));
      }
    })();

    inFlightRef.current[key] = promise;
    return promise;
  }, []);

  const fetchUsers = useCallback(
    (force = false) =>
      fetchResource("users", () => axiosClient.get("/api/user/"), setAllUsers, force),
    [fetchResource]
  );

  const fetchDoctors = useCallback(
    (force = false) =>
      fetchResource("doctors", () => axiosClient.get("/api/doctor/"), setDoctors, force),
    [fetchResource]
  );

  const fetchSlips = useCallback(
    (force = false) =>
      fetchResource(
        "slips",
        () =>
          axiosClient.get("/api/patient-slips/", {
            params: { limit: 50, offset: 0, deleted: "false" },
          }),
        setAllSlips,
        force
      ),
    [fetchResource]
  );

  const fetchFees = useCallback(
    (force = false) =>
      fetchResource("fees", () => axiosClient.get("/api/fees/"), setFeesTypes, force),
    [fetchResource]
  );

  const fetchServices = useCallback(
    (force = false) =>
      fetchResource("services", () => axiosClient.get("/api/services/"), setServices, force),
    [fetchResource]
  );

  const fetchDiscounts = useCallback(
    (force = false) =>
      fetchResource("discounts", () => axiosClient.get("/api/discounts/"), setDiscounts, force),
    [fetchResource]
  );

  const fetchCommunityCards = useCallback(
    (force = false) =>
      fetchResource(
        "communityCard",
        () =>
          axiosClient.get("/api/community-cards/", {
            params: { limit: 50, offset: 0 },
          }),
        setCommunityCard,
        force
      ),
    [fetchResource]
  );

  const fetchDeletedSlips = useCallback(
    (force = false) =>
      fetchResource(
        "deleteSlips",
        () => axiosClient.get("/api/patient-slips?limit=100&offset=0&deleted=true"),
        setDeleteSlips,
        force
      ),
    [fetchResource]
  );

  const fetchUserProfile = useCallback(async () => {
    const token = localStorage.getItem("accessToken");
    const rawUser = localStorage.getItem("user");
    if (!token || !rawUser) {
      setUser(null);
      setLoading(false);
      navigate("/login");
      return false;
    }

    try {
      const loginUser = JSON.parse(rawUser);
      setUser(loginUser);
      setLoading(false);
      return true;
    } catch {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("user");
      setUser(null);
      setLoading(false);
      navigate("/login");
      return false;
    }
  }, [navigate]);

  const logOutHandler = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");
    loadedRef.current = {};
    inFlightRef.current = {};
    setUser(null);
    setAllUsers([]);
    setDoctors([]);
    setAllSlips([]);
    setFeesTypes([]);
    setDeleteSlips([]);
    setServices([]);
    setDiscounts([]);
    setCommunityCard([]);
    setResourceLoading({});
    navigate("/login");
  }, [navigate]);

  useEffect(() => {
    fetchUserProfile();
  }, [fetchUserProfile]);

  useEffect(() => {
    const handleUnauthorized = () => {
      logOutHandler();
    };
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("auth:unauthorized", handleUnauthorized);
  }, [logOutHandler]);

  const saveDataOffline = useCallback((data) => {
    let storedData = JSON.parse(localStorage.getItem("offlineData")) || [];
    storedData.push(data);
    localStorage.setItem("offlineData", JSON.stringify(storedData));
  }, []);

  const syncDataOnline = async () => {
    let storedData = JSON.parse(localStorage.getItem("offlineData")) || [];
    if (storedData.length === 0) return;
    try {
      await axiosClient.post("/api/patient-slips/bulk", storedData);
      localStorage.removeItem("offlineData");
      toast.success("Data synced successfully!");
    } catch (error) {
      console.error("Sync failed, will retry later", error);
    }
  };

  const contextValue = useMemo(
    () => ({
      user,
      allUsers,
      today,
      doctors,
      allSlips,
      feesTypes,
      deleteSlips,
      services,
      discounts,
      communityCard,
      sidebarMobileOpen,
      setSidebarMobileOpen,
      theme,
      setTheme,
      resourceLoading,
      fetchUserProfile,
      logOutHandler,
      setAllUsers,
      setAllSlips,
      setDoctors,
      setFeesTypes,
      setDeleteSlips,
      setServices,
      setDiscounts,
      setCommunityCard,
      saveDataOffline,
      fetchUsers,
      fetchDoctors,
      fetchSlips,
      fetchFees,
      fetchServices,
      fetchDiscounts,
      fetchCommunityCards,
      fetchDeletedSlips,
    }),
    [
      user,
      allUsers,
      today,
      doctors,
      allSlips,
      feesTypes,
      deleteSlips,
      services,
      discounts,
      communityCard,
      sidebarMobileOpen,
      theme,
      setTheme,
      resourceLoading,
      fetchUserProfile,
      logOutHandler,
      saveDataOffline,
      fetchUsers,
      fetchDoctors,
      fetchSlips,
      fetchFees,
      fetchServices,
      fetchDiscounts,
      fetchCommunityCards,
      fetchDeletedSlips,
    ]
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center w-full">
        <Loader />
      </div>
    );
  }

  return (
    <mainContext.Provider value={contextValue}>
      {children}
    </mainContext.Provider>
  );
};
