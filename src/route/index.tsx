import { createBrowserRouter } from "react-router-dom"
import { FallbackErrorPage } from "page/fallback"

import { dashboardRoute, bootcampRoute, authRoute } from 'route/module'
import { AuthLayout, DashboardLayout, RootLayout } from "route/layout"
import { AuthAccountPage, AuthAccountUpdatePage, ManagePage, CourseWorkspacePage, BootcampCourseCms, AdminOverviewPage, AdminLayout, AdminUsersPage, AdminInvitationsPage, AdminAuditPage, SecurityTokenPage, ForgotPasswordPage, AccountSecurityPage } from 'route/element'
import { AuthGuard, GuestGuard } from "route/guard"
import { AppProtectedRoute } from 'component/app'
import { PATH } from 'route/path'

const router = createBrowserRouter([
    {
        element     : <RootLayout />,
        errorElement: <FallbackErrorPage />,
        children    : [
           ...dashboardRoute,
           ...bootcampRoute,
           { path: PATH.COURSE.ROOT, element: <CourseWorkspacePage /> },
           { path: PATH.COURSE.DETAIL, element: <CourseWorkspacePage /> },
        ]
    },
    {
        element: <AuthLayout />,
        children: [
            { path: PATH.AUTH.RESET_PASSWORD, element: <SecurityTokenPage /> },
            { path: PATH.AUTH.ACCEPT_INVITATION, element: <SecurityTokenPage invitation /> },
            { path: PATH.AUTH.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
            { path: '/reset-password', element: <SecurityTokenPage /> },
            { path: '/accept-trainer-invitation', element: <SecurityTokenPage invitation /> }
        ]
    },
    {
        element: <GuestGuard />,
        children: [
            {
                element : <AuthLayout />,
                children: [
                    ...authRoute
                ]
            }
        ]
    },
    {
        element: <AuthGuard />,
        children: [
            {
                element: <DashboardLayout />,
                children: [
                    {
                        path   : PATH.AUTH.ACCOUNT.ROOT,
                        element: <AuthAccountPage />
                    },
                    { path: PATH.AUTH.ACCOUNT.UPDATE, element: <AuthAccountUpdatePage /> },

                    {
                        element: <AppProtectedRoute permission="manage:any" />,
                        children: [
                            { element: <AdminLayout />, children: [
                                { path: PATH.ADMIN.ROOT, element: <AdminOverviewPage /> },
                                { path: PATH.ADMIN.USER, element: <AdminUsersPage /> },
                                { path: PATH.ADMIN.SECURITY, element: <AdminUsersPage security /> },
                                { path: PATH.ADMIN.INVITATIONS, element: <AdminInvitationsPage /> },
                                { path: PATH.ADMIN.AUDIT, element: <AdminAuditPage /> },
                                { path: PATH.ADMIN.BOOTCAMP, element: <BootcampCourseCms /> }
                            ] }
                        ]
                    },
                    { path: PATH.AUTH.SETTING, element: <AccountSecurityPage /> },
                    {
                        element: <AppProtectedRoute roles={['trainer', 'admin']} />,
                        children: [
                            {
                                path   : PATH.AUTH.MANAGE,
                                element: <ManagePage />
                            }
                        ]
                    }
                ]
            }
        ]
    }
])

export default router

