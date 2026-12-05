import { Navigate } from 'react-router-dom'
import NotFound from '../pages/NotFound.jsx'
import DashboardHome from '../pages/DashboardHome.jsx'
import Orders from '../pages/Orders.jsx'
import InvoiceA4 from '../pages/InvoiceA4.jsx'
import Clients from '../pages/Clients.jsx'
import Finance from '../pages/Finance.jsx'
import Calendar from '../pages/Calendar.jsx'
import ServiceAdmin from '../pages/ServiceAdmin.jsx'
import ProductAdmin from '../pages/ProductAdmin.jsx'
import ProjectAdmin from '../pages/ProjectAdmin.jsx'
import Templates from '../pages/Templates.jsx'
import LinktreeAdmin from '../pages/LinktreeAdmin.jsx'
import WeddingEventAdmin from '../pages/WeddingEventAdmin.jsx'
import Profile from '../pages/Profile.jsx'
import Settings from '../pages/Settings.jsx'
import { DASHBOARD_PATHS as D, PUBLIC_PATHS as P } from './paths.js'

// Rute di bawah /dashboard. Path bersifat relatif terhadap layout dashboard.
export const dashboardRoutes = [
  { index: true, element: <DashboardHome /> },
  { path: D.orders, element: <Orders /> },
  { path: D.orderInvoice, element: <InvoiceA4 /> },
  { path: D.clients, element: <Clients /> },
  { path: D.finance, element: <Finance /> },
  { path: D.calendar, element: <Calendar /> },
  { path: D.services, element: <ServiceAdmin /> },
  { path: D.packages, element: <ProductAdmin /> },
  { path: D.projects, element: <ProjectAdmin /> },
  { path: D.linktree, element: <LinktreeAdmin /> },
  { path: D.eventLinks, element: <WeddingEventAdmin /> },
  { path: D.templates, element: <Templates /> },
  { path: D.profile, element: <Profile /> },
  { path: D.settings, element: <Settings /> },
  { path: 'products', element: <Navigate to={`${D.root}/${D.packages}`} replace /> },
  { path: 'bag', element: <Navigate to={P.packages} replace /> },
  { path: '*', element: <NotFound /> },
]
