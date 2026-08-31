import { useState } from "react";
import {
  User,
  AtSign,
  Mail,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  Rocket,
  Sparkles,
} from "lucide-react";

import "./register.css";

function Register({ onSwitch, onRegistered }) {

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState("");
  const [popup, setPopup] = useState(false);

  const passwordRules = {
    length: password.length >= 8,
    uppercase: /[A-Z]/.test(password),
    lowercase: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };

  const passwordValid =
    passwordRules.length &&
    passwordRules.uppercase &&
    passwordRules.lowercase &&
    passwordRules.number &&
    passwordRules.special;

  const handleRegister = (e) => {

    e.preventDefault();

    setError("");

    // FULL NAME VALIDATION
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    // USERNAME VALIDATION
    if (!username.trim()) {
      setError("Please enter a username.");
      return;
    }

    if (!/^[a-zA-Z0-9_]{4,20}$/.test(username)) {
      setError(
        "Username must be 4-20 characters and contain only letters, numbers or _."
      );
      return;
    }

    // EMAIL VALIDATION
    if (!email.trim()) {
      setError("Please enter your email.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    // PASSWORD VALIDATION
    if (!passwordValid) {
      setError("Password does not meet all the requirements.");
      return;
    }

    // CONFIRM PASSWORD
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    // GET EXISTING USERS
    const users =
      JSON.parse(localStorage.getItem("assigntrackUsers")) || [];

    // USERNAME CHECK
    const usernameExists = users.some(
      (user) =>
        user.username.toLowerCase() ===
        username.trim().toLowerCase()
    );

    if (usernameExists) {
      setError(
        "This username is already taken. Please choose another username."
      );
      return;
    }

    // EMAIL CHECK
    const emailExists = users.some(
      (user) =>
        user.email.toLowerCase() ===
        email.trim().toLowerCase()
    );

    if (emailExists) {
      setError("An account with this email already exists.");
      return;
    }

    // ==========================================
    // CREATE NEW STUDENT ACCOUNT
    // ==========================================

    const newUser = {
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      password: password,

      // EVERY NORMAL REGISTRATION IS A STUDENT
      role: "student",
    };

    // SAVE USER
    users.push(newUser);

    localStorage.setItem(
      "assigntrackUsers",
      JSON.stringify(users)
    );

    // SHOW SUCCESS POPUP
    setPopup(true);

    // GO TO LOGIN
    setTimeout(() => {
      onRegistered(newUser);
    }, 2000);
  };

  return (
    <div className="register-page">

      {/* =========================
          LEFT SIDE
      ========================= */}

      <div className="register-visual">

        <div className="register-visual-content">

          {/* COLLEGE BRANDING */}

          <div className="college-branding">

            <img
              src="/aiktc-logo.png"
              alt="Anjuman-I-Islam Kalsekar Technical Campus"
              className="college-logo"
            />

            <div className="college-info">

              <h3>ANJUMAN-I-ISLAM</h3>

              <p>KALSEKAR TECHNICAL CAMPUS</p>

              <span>PANVEL, NAVI MUMBAI</span>

            </div>

          </div>


          {/* ASSIGNTRACK BRANDING */}

          <div className="register-logo-area">

            <img
              src="/assigntrack-logo.png"
              alt="AssignTrack"
              className="register-main-logo"
            />

            <h1>AssignTrack</h1>

            <p>
              Smart Assignment Submission & Tracking
            </p>

          </div>


          {/* STUDENT IMAGE */}

          <div className="register-student-image">

            <img
              src="/student.png"
              alt="Students using AssignTrack"
            />

          </div>


          {/* TAGLINE */}

          <div className="register-tagline">

            <h2>
              Start Your Journey{" "}

              <Rocket
                className="professional-icon"
                size={23}
                strokeWidth={1.8}
              />

            </h2>

            <p>
              Create your account and take control
              of your assignments.
            </p>

          </div>

        </div>

      </div>


      {/* =========================
          RIGHT SIDE FORM
      ========================= */}

      <div className="register-form-section">

        <div className="register-card">

          <div className="form-heading">

            <h2>
              Create Account{" "}

              <Sparkles
                className="professional-icon"
                size={22}
                strokeWidth={1.8}
              />

            </h2>

            <p>
              Join AssignTrack and manage your assignments
              smarter.
            </p>

          </div>


          <form onSubmit={handleRegister}>

            {/* FULL NAME */}

            <div className="register-input-group">

              <label>Full Name</label>

              <div className="register-input-wrapper">

                <span className="register-input-icon">

                  <User
                    size={16}
                    strokeWidth={1.8}
                  />

                </span>

                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) =>
                    setName(e.target.value)
                  }
                />

              </div>

            </div>


            {/* USERNAME */}

            <div className="register-input-group">

              <label>Username</label>

              <div className="register-input-wrapper">

                <span className="register-input-icon">

                  <AtSign
                    size={16}
                    strokeWidth={1.8}
                  />

                </span>

                <input
                  type="text"
                  placeholder="Choose a unique username"
                  value={username}
                  onChange={(e) =>
                    setUsername(e.target.value)
                  }
                />

              </div>

              <small>
                4–20 characters • letters, numbers and _
              </small>

            </div>


            {/* EMAIL */}

            <div className="register-input-group">

              <label>Email Address</label>

              <div className="register-input-wrapper">

                <span className="register-input-icon">

                  <Mail
                    size={16}
                    strokeWidth={1.8}
                  />

                </span>

                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) =>
                    setEmail(e.target.value)
                  }
                />

              </div>

            </div>


            {/* PASSWORD */}

            <div className="register-input-group">

              <label>Password</label>

              <div className="register-input-wrapper">

                <span className="register-input-icon">

                  <Lock
                    size={16}
                    strokeWidth={1.8}
                  />

                </span>

                <input
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                />

                <button
                  type="button"
                  className="register-eye"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >

                  {showPassword ? (

                    <EyeOff
                      size={17}
                      strokeWidth={1.8}
                    />

                  ) : (

                    <Eye
                      size={17}
                      strokeWidth={1.8}
                    />

                  )}

                </button>

              </div>


              {/* PASSWORD RULES */}

              <div className="password-rules">

                <p
                  className={
                    passwordRules.length
                      ? "valid"
                      : ""
                  }
                >
                  {passwordRules.length
                    ? "✓"
                    : "○"}{" "}
                  At least 8 characters
                </p>

                <p
                  className={
                    passwordRules.uppercase
                      ? "valid"
                      : ""
                  }
                >
                  {passwordRules.uppercase
                    ? "✓"
                    : "○"}{" "}
                  One uppercase letter
                </p>

                <p
                  className={
                    passwordRules.lowercase
                      ? "valid"
                      : ""
                  }
                >
                  {passwordRules.lowercase
                    ? "✓"
                    : "○"}{" "}
                  One lowercase letter
                </p>

                <p
                  className={
                    passwordRules.number
                      ? "valid"
                      : ""
                  }
                >
                  {passwordRules.number
                    ? "✓"
                    : "○"}{" "}
                  One number
                </p>

                <p
                  className={
                    passwordRules.special
                      ? "valid"
                      : ""
                  }
                >
                  {passwordRules.special
                    ? "✓"
                    : "○"}{" "}
                  One special character
                </p>

              </div>

            </div>


            {/* CONFIRM PASSWORD */}

            <div className="register-input-group">

              <label>Confirm Password</label>

              <div className="register-input-wrapper">

                <span className="register-input-icon">

                  <Lock
                    size={16}
                    strokeWidth={1.8}
                  />

                </span>

                <input
                  type={
                    showConfirm
                      ? "text"
                      : "password"
                  }
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) =>
                    setConfirmPassword(e.target.value)
                  }
                />

                <button
                  type="button"
                  className="register-eye"
                  onClick={() =>
                    setShowConfirm(!showConfirm)
                  }
                >

                  {showConfirm ? (

                    <EyeOff
                      size={17}
                      strokeWidth={1.8}
                    />

                  ) : (

                    <Eye
                      size={17}
                      strokeWidth={1.8}
                    />

                  )}

                </button>

              </div>

            </div>


            {/* ERROR */}

            {error && (

              <div className="register-error">

                <AlertTriangle
                  size={16}
                  strokeWidth={1.8}
                />

                <span>{error}</span>

              </div>

            )}


            {/* BUTTON */}

            <button
              type="submit"
              className="register-button"
            >
              Create Account
            </button>

          </form>


          {/* LOGIN */}

          <p className="already-account">

            Already have an account?

            <button onClick={onSwitch}>
              Login
            </button>

          </p>

        </div>

      </div>


      {/* =========================
          SUCCESS POPUP
      ========================= */}

      {popup && (

        <div className="register-popup-overlay">

          <div className="register-success-popup">

            <div className="register-success-circle">
              ✓
            </div>

            <h2>

              Account Created!{" "}

              <span className="popup-professional-icon">

                <Sparkles
                  size={21}
                  strokeWidth={1.8}
                />

              </span>

            </h2>

            <p>
              Welcome to AssignTrack,{" "}
              <strong>{name}</strong>!
            </p>

            <p>
              Your account has been created successfully.
            </p>

            <div className="register-loading"></div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Register;