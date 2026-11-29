import { lazy } from "react"
import { Loadable } from "route/loadable"

export const DashboardPage      = Loadable(lazy(() => import("page/dashboard/dashboard.page")))
export const BootcampListPage   = Loadable(lazy(() => import('page/bootcamp/bootcamp-list-page')))
    export const BootcampDetailPage = Loadable(lazy(() => import('page/bootcamp/bootcamp-detail-page')))

// auth
export const AuthLogInPage         = Loadable(lazy(() => import('page/auth/auth-login-page')))
export const AuthRegisterPage      = Loadable(lazy(() => import('page/auth/auth-register-page')))
export const AuthAccountPage       = Loadable(lazy(() => import('page/auth/auth-account-page')))
    export const AuthAccountUpdatePage = Loadable(lazy(() => import('page/auth/auth-account-update-page')))
export const ManagePage            = Loadable(lazy(() => import('page/manage/manage-page')))

export const CourseWorkspacePage = Loadable(lazy(() => import('page/course/course-workspace-page')))

export const BootcampCourseCms = Loadable(lazy(() => import('page/manage/bootcamp-course-cms')))

export const AdminOverviewPage = Loadable(lazy(() => import('page/manage/admin-overview-page')))


export const AdminLayout = Loadable(lazy(() => import('page/admin/admin-layout')))
export const AdminUsersPage = Loadable(lazy(() => import('page/admin/admin-users-page')))
export const AdminInvitationsPage = Loadable(lazy(() => import('page/admin/admin-invitations-page')))
export const AdminAuditPage = Loadable(lazy(() => import('page/admin/admin-audit-page')))
export const SecurityTokenPage = Loadable(lazy(() => import('page/auth/security-token-page')))
export const ForgotPasswordPage = Loadable(lazy(() => import('page/auth/forgot-password-page')))
export const AccountSecurityPage = Loadable(lazy(() => import('page/auth/account-security-page')))
