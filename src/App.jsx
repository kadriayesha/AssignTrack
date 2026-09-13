import { useState } from "react";

import Login from "./login";
import Register from "./register";

import PortalDashboard from "./PortalDashboard";
import { getStoredUser, login, logout } from "./api";

function App() {
  const [page, setPage] = useState("login");
  const [currentUser, setCurrentUser] = useState(getStoredUser);

  // ==============================
  // LOGIN
  // ==============================

  const handleLogin = async (credentials) => {
    const user = await login(credentials);
    setCurrentUser(user);
  };

  // ==============================
  // LOGOUT
  // ==============================

  const handleLogout = () => {
    logout();
    setCurrentUser(null);
    setPage("login");
  };

  // ==============================
  // ROLE BASED DASHBOARD
  // ==============================

  if (currentUser) {

    if (["student", "faculty", "admin"].includes(currentUser.role)) {
      return <PortalDashboard user={currentUser} onLogout={handleLogout} />;
    }

    // UNKNOWN ROLE
    return (
      <div style={{ padding: "40px" }}>
        <h2>Invalid user role</h2>

        <button onClick={handleLogout}>
          Back to Login
        </button>
      </div>
    );
  }

  // ==============================
  // LOGIN / REGISTER
  // ==============================

  return (
    <>
      {page === "login" ? (
        <Login
          onSwitch={() => setPage("register")}
          onLogin={handleLogin}
        />
      ) : (
        <Register
          onSwitch={() => setPage("login")}
          onRegistered={() => setPage("login")}
        />
      )}
    </>
  );
}

export default App;