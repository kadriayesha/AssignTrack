import { useState } from "react";
import {
  User,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  PartyPopper,
} from "lucide-react";

import "./login.css";

function Login({ onSwitch, onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [error, setError] = useState("");
  const [popup, setPopup] = useState(false);
  const [popupName, setPopupName] = useState("");

  const handleLogin = (e) => {
    e.preventDefault();

    setError("");

    if (!username.trim() || !password.trim()) {
      setError("Please enter username and password.");
      return;
    }

    const users =
      JSON.parse(localStorage.getItem("assigntrackUsers")) || [];

    const user = users.find(
      (item) =>
        item.username.toLowerCase() ===
          username.trim().toLowerCase() &&
        item.password === password
    );

    if (!user) {
      setError("Invalid username or password.");
      return;
    }

    setPopupName(user.name);
    setPopup(true);

    setTimeout(() => {
      onLogin(user);
    }, 1800);
  };

  return (
    <div className="auth-page">

      {/* =================================================
          LEFT SIDE
      ================================================= */}

      <div className="auth-visual">

        <div className="visual-content">

          

    
        


          {/* ASSIGNTRACK BRANDING */}

          <div className="logo-area">

            <img
              src="/assigntrack-logo.png"
              alt="AssignTrack Logo"
              className="main-logo"
            />

            <h1>AssignTrack</h1>

            <p>
              Smart Assignment Submission & Tracking
            </p>

          </div>


          {/* STUDENT IMAGE */}

          <div className="student-image-container">

            <img
              src="/student.png"
              alt="Students using AssignTrack"
              className="student-image"
            />

          </div>


          {/* TAGLINE */}

          <div className="visual-text">

            <h2>Stay Organized.</h2>

            <h2>Submit On Time.</h2>

            <p>
              Manage your assignments easily and never
              miss a deadline.
            </p>

          </div>

        </div>

      </div>


      {/* =================================================
          RIGHT SIDE
      ================================================= */}

      <div className="auth-form-section">

        <div className="auth-card">

          {/* MOBILE BRANDING */}

          <div className="mobile-logo">

            <img
              src="/college-logo.png"
              alt="College Logo"
            />

            <div>
              <strong>ANJUMAN-I-ISLAM'S</strong>
              <span>Kalsekar Technical Campus</span>
            </div>

          </div>


          {/* FORM HEADING */}

          <div className="form-heading">

            <h2>
              Welcome Back!{" "}
              <span className="heading-icon">
                <PartyPopper
                  size={24}
                  strokeWidth={1.8}
                />
              </span>
            </h2>

            <p>
              Login to continue to your AssignTrack account
            </p>

          </div>


          <form onSubmit={handleLogin}>

            {/* USERNAME */}

            <div className="input-group">

              <label>Username</label>

              <div className="input-wrapper">

                <span className="input-icon">
                  <User
                    size={18}
                    strokeWidth={1.8}
                  />
                </span>

                <input
                  type="text"
                  placeholder="Enter your username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                />

              </div>

            </div>


            {/* PASSWORD */}

            <div className="input-group">

              <label>Password</label>

              <div className="input-wrapper">

                <span className="input-icon">
                  <Lock
                    size={18}
                    strokeWidth={1.8}
                  />
                </span>

                <input
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                />

                <button
                  type="button"
                  className="eye-button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >
                  {showPassword ? (
                    <EyeOff
                      size={18}
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Eye
                      size={18}
                      strokeWidth={1.8}
                    />
                  )}
                </button>

              </div>

            </div>


            {/* ERROR */}

            {error && (
              <div className="error-message">

                <AlertTriangle
                  size={17}
                  strokeWidth={1.8}
                />

                <span>{error}</span>

              </div>
            )}


            {/* REMEMBER / FORGOT */}

            <div className="forgot-row">

              <label className="remember">

                <input type="checkbox" />

                <span>Remember me</span>

              </label>

              <button
                type="button"
                className="forgot-button"
                onClick={() =>
                  alert(
                    "Password reset feature will be added soon."
                  )
                }
              >
                Forgot Password?
              </button>

            </div>


            {/* LOGIN BUTTON */}

            <button
              type="submit"
              className="login-button"
            >
              Login
            </button>

          </form>


          {/* OR */}

          <div className="divider">
            <span>OR</span>
          </div>


          {/* SOCIAL LOGIN */}

          <div className="social-buttons">

            <button
              type="button"
              onClick={() =>
                alert(
                  "Google login will be connected when authentication is added."
                )
              }
            >
              <span>G</span>
              Continue with Google
            </button>

            <button
              type="button"
              onClick={() =>
                alert(
                  "Microsoft login will be connected when authentication is added."
                )
              }
            >
              <span>M</span>
              Continue with Microsoft
            </button>

          </div>


          {/* REGISTER */}

          <p className="switch-text">

            Don't have an account?

            <button onClick={onSwitch}>
              Create Account
            </button>

          </p>

        </div>

      </div>


      {/* =================================================
          SUCCESS POPUP
      ================================================= */}

      {popup && (

        <div className="popup-overlay">

          <div className="success-popup">

            <div className="success-circle">
              ✓
            </div>

            <h2>

              Welcome, {popupName}!{" "}

              <PartyPopper
                className="popup-icon"
                size={23}
                strokeWidth={1.8}
              />

            </h2>

            <p>
              Login successful!
              <br />
              Redirecting you to AssignTrack...
            </p>

            <div className="loading-line"></div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Login;