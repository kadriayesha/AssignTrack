import { useState } from "react";

import Login from "./Login";
import Register from "./Register";

import StudentDashboard from "./studentdashboard";
import FacultyDashboard from "./FacultyDashboard";
import AdminDashboard from "./AdminDashboard";

function App() {
  const [page, setPage] = useState("login");
  const [currentUser, setCurrentUser] = useState(null);

  // ==============================
  // LOGIN
  // ==============================

  const handleLogin = (user) => {
    setCurrentUser(user);
  };

  // ==============================
  // LOGOUT
  // ==============================

  const handleLogout = () => {
    setCurrentUser(null);
    setPage("login");
  };

  // ==============================
  // ROLE BASED DASHBOARD
  // ==============================

  if (currentUser) {

    // STUDENT
    if (currentUser.role === "student") {
      return (
        <StudentDashboard
          user={currentUser}
          onLogout={handleLogout}
        />
      );
    }

    // FACULTY
    if (currentUser.role === "faculty") {
      return (
        <FacultyDashboard
          user={currentUser}
          onLogout={handleLogout}
        />
      );
    }

    // ADMIN
    if (currentUser.role === "admin") {
      return (
        <AdminDashboard
          user={currentUser}
          onLogout={handleLogout}
        />
      );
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