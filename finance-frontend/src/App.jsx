import { BrowserRouter, Routes, Route } from "react-router-dom";
import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import { isAuthenticated } from "./utils/auth";
import Transactions from "./pages/Transactions";


function App() {
  return (
    <BrowserRouter>
      <Routes>
  <Route path="/" element={<Register />} />
  <Route path="/register" element={<Register />} />
  <Route path="/login" element={<Login />} />

  <Route
    path="/dashboard"
    element={isAuthenticated() ? <Dashboard /> : <Login />}
  />
  <Route
  path="/transactions"
  element={isAuthenticated() ? <Transactions /> : <Login />}
/>

</Routes>

    </BrowserRouter>
  );
}

export default App;
