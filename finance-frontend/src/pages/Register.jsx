import { useState } from "react";
import api from "../api/api";
import AuthCard from "../components/AuthCard";

function Register() {
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.username) {
      alert("Username is required");
      return;
    }
    if (!form.email || !form.email.includes("@")) {
      alert("Enter a valid email");
      return;
    }
    if (!form.password || form.password.length < 8) {
      alert("Password must be at least 8 characters");
      return;
    }

    try {
      await api.post("/register", form);

      const loginRes = await api.post("/login", {
        email: form.email,
        password: form.password,
      });

      localStorage.setItem("token", loginRes.data.access_token);
      window.location.href = "/dashboard";
    } catch (err) {
      alert(err.response?.data?.detail || "Registration failed");
    }
  };

  return (
    <AuthCard title="Create Account">
      <form onSubmit={handleSubmit}>
        <input
          name="username"
          placeholder="Username"
          onChange={handleChange}
        />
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

        <button type="submit">Register</button>

        <p>
          Already have an account? <a href="/login">Login</a>
        </p>
      </form>
    </AuthCard>
  );
}

export default Register;
