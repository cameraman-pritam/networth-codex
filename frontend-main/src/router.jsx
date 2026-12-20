import { createBrowserRouter } from "react-router";
import AppShell from "./components/AppShell";
import {
  HydrateFallback,
  RouteErrorBoundary,
} from "./components/RouteFallback";

export const router = createBrowserRouter([
  {
    path: "/",
    hydrateFallbackElement: <HydrateFallback />,
    errorElement: <RouteErrorBoundary />,
    lazy: async () => ({
      Component: (await import("./routes/LandingPage")).default,
    }),
  },
  {
    path: "/auth",
    hydrateFallbackElement: <HydrateFallback />,
    errorElement: <RouteErrorBoundary />,
    lazy: async () => ({
      Component: (await import("./routes/AuthPage")).default,
    }),
  },
  {
    path: "/signup",
    hydrateFallbackElement: <HydrateFallback />,
    errorElement: <RouteErrorBoundary />,
    lazy: async () => ({
      Component: (await import("./routes/SignupPage")).default,
    }),
  },
  {
    path: "/about",
    hydrateFallbackElement: <HydrateFallback />,
    errorElement: <RouteErrorBoundary />,
    lazy: async () => ({
      Component: (await import("./routes/AboutPage")).default,
    }),
  },
  {
    Component: AppShell,
    hydrateFallbackElement: <HydrateFallback />,
    errorElement: <RouteErrorBoundary />,
    children: [
      {
        path: "/dashboard",
        lazy: async () => ({
          Component: (await import("./routes/DashboardPage")).default,
        }),
      },
      {
        path: "/tracker",
        lazy: async () => ({
          Component: (await import("./routes/TrackerPage")).default,
        }),
      },
      {
        path: "/goals",
        lazy: async () => ({
          Component: (await import("./routes/GoalsPage")).default,
        }),
      },
      {
        path: "/challenges",
        lazy: async () => ({
          Component: (await import("./routes/ChallengesPage")).default,
        }),
      },
      {
        path: "/analytics",
        lazy: async () => ({
          Component: (await import("./routes/AnalyticsPage")).default,
        }),
      },
      {
        path: "/settings",
        lazy: async () => ({
          Component: (await import("./routes/SettingsPage")).default,
        }),
      },
      {
        path: "/profile",
        lazy: async () => ({
          Component: (await import("./routes/ProfilePage")).default,
        }),
      },
    ],
  },
  {
    path: "*",
    errorElement: <RouteErrorBoundary />,
    lazy: async () => ({
      Component: (await import("./routes/LandingPage")).default,
    }),
  },
]);
