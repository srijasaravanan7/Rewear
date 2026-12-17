import { Outlet } from "react-router-dom";
import GlobalNav from "./GlobalNav";
import SiteFooter from "./SiteFooter";

function AppLayout({ isLoggedIn, currentUser, onLogout }) {
  return (
    <div className="app-shell">
      <GlobalNav
        isLoggedIn={isLoggedIn}
        currentUser={currentUser}
        onLogout={onLogout}
      />

      <Outlet />

      <SiteFooter />
    </div>
  );
}

export default AppLayout;
