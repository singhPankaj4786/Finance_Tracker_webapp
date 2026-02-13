import { useState } from "react";
import api from "../api/api";
import AuthCard from "../components/AuthCard";

function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });
  // Added loading state
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.email || !form.email.includes("@")) {
      alert("Enter a valid email");
      return;
    }
    if (!form.password || form.password.length < 8) {
      alert("Password must be at least 8 characters");
      return;
    }

    setIsLoading(true); // Start loading
    try {
      const res = await api.post("/login", form);
      localStorage.setItem("token", res.data.access_token);
      window.location.href = "/dashboard";
    } catch (err) {
      alert(err.response?.data?.detail || "Login failed");
    } finally {
      setIsLoading(false); // Stop loading
    }
  };

  return (
    <AuthCard title="Login">
      <form onSubmit={handleSubmit}>
        <input name="email" placeholder="Email" onChange={handleChange} />
        <input
          name="password"
          type="password"
          placeholder="Password"
          onChange={handleChange}
        />

        {/* Button updates text and disables during loading */}
        <button type="submit" disabled={isLoading}>
          {isLoading ? "Processing..." : "Login"}
        </button>

        <div style={{ marginTop: "15px", textAlign: "center" }}>
          {isLoading ? (
            <p
              // style={{
              //   color: "#007bff",
              //   fontWeight: "bold",
              //   fontSize: "0.9rem",
              // }}
            >
              Please wait, user is trying to login ...
            </p>
          ) : (
            <p>
              New here? <a href="/register">Create an account</a>
            </p>
          )}
        </div>
      </form>
    </AuthCard>
  );
}

export default Login;
