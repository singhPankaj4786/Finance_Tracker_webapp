import { useState } from "react";
import api from "../api/api";
import AuthCard from "../components/AuthCard";

function Login() {
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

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

    try {
      const res = await api.post("/login", form);
      localStorage.setItem("token", res.data.access_token);
      window.location.href = "/dashboard";
    } catch (err) {
      alert(err.response?.data?.detail || "Login failed");
    }
  };

  return (
    <AuthCard title="Login">
      <form onSubmit={handleSubmit}>
        <input
          name="email"
          placeholder="Email"
          onChange={handleChange}
        />
        <input
          name="password"
          type="password"
          placeholder="Password"
          onChange={handleChange}
        />

        <button type="submit">Login</button>

        <p>
          New here? <a href="/register">Create an account</a>
        </p>
      </form>
    </AuthCard>
  );
}

export default Login;
