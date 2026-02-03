import { useEffect, useState } from "react";
import api from "../api/api";

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [budget, setBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch summary
    api.get("/summary")
      .then((res) => {
        setSummary(res.data);
        setLoading(false);
      })
      .catch(handleAuthError);

    // Fetch recent transactions
    api.get("/transactions")
      .then((res) => {
        setRecentTransactions(res.data.slice(0, 5));
      })
      .catch(() => {});

    // Fetch budget
    api.get("/settings")
      .then((res) => {
        setBudget(res.data.monthly_budget);
        setBudgetInput(res.data.monthly_budget);
      })
      .catch(() => {});
  }, []);

  const handleAuthError = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
  };

  const updateBudget = async () => {
    if (!budgetInput || budgetInput <= 0) {
      alert("Budget must be a positive number");
      return;
    }

    try {
      const res = await api.put("/settings", {
        monthly_budget: Number(budgetInput),
      });
      setBudget(res.data.monthly_budget);
    } catch {
      alert("Failed to update budget");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  if (loading) {
    return <p style={{ padding: 20 }}>Loading dashboard...</p>;
  }

  const expense = summary.total_expense;
  const percentUsed =
    budget > 0
      ? Math.min(Math.round((expense / budget) * 100), 100)
      : 0;

  let barColor = "#3b82f6"; // blue
  if (percentUsed >= 70 && percentUsed < 100) barColor = "#f59e0b"; // orange
  if (percentUsed >= 100) barColor = "#ef4444"; // red

  return (
    <div style={{ padding: "24px" }}>
      <h2>Dashboard</h2>

      {/* Summary Cards */}
      <div style={styles.cardContainer}>
        <div style={styles.card}>
          <p>Total Balance</p>
          <h3>₹ {summary.balance}</h3>
        </div>
        <div style={styles.card}>
          <p>Total Income</p>
          <h3>₹ {summary.total_income}</h3>
        </div>
        <div style={styles.card}>
          <p>Total Expense</p>
          <h3>₹ {summary.total_expense}</h3>
        </div>
      </div>

      {/* Budget Section */}
      <h3 style={{ marginTop: "32px" }}>Monthly Budget</h3>

      <div style={styles.budgetBox}>
        <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
          <input
            type="number"
            placeholder="Set monthly budget"
            value={budgetInput}
            onChange={(e) => setBudgetInput(e.target.value)}
          />
          <button onClick={updateBudget}>Save</button>
        </div>

        <div style={styles.budgetInfo}>
          <span>Budget: ₹ {budget}</span>
          <span>Spent: ₹ {expense}</span>
        </div>

        <div style={styles.progressBarBg}>
          <div
            style={{
              ...styles.progressBarFill,
              width: `${percentUsed}%`,
              backgroundColor: barColor,
            }}
          />
        </div>

        <p style={{ marginTop: "8px", fontSize: "14px" }}>
          {percentUsed}% of monthly budget used
        </p>
      </div>

      {/* Recent Transactions */}
      <h3 style={{ marginTop: "32px" }}>Recent Transactions</h3>

      <table style={styles.table}>
        <thead>
          <tr>
            <th>Type</th>
            <th>Category</th>
            <th>Amount</th>
            <th>Description</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>
          {recentTransactions.length === 0 ? (
            <tr>
              <td colSpan="5" style={{ textAlign: "center", padding: "12px" }}>
                No recent transactions
              </td>
            </tr>
          ) : (
            recentTransactions.map((t) => (
              <tr key={t.id}>
                <td style={{ color: t.type === "INCOME" ? "green" : "red" }}>
                  {t.type}
                </td>
                <td>{t.category}</td>
                <td>₹ {t.amount}</td>
                <td>{t.description || "-"}</td>
                <td>{new Date(t.occurred_at).toLocaleString()}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <p style={{ marginTop: "12px" }}>
        <a href="/transactions">View all transactions →</a>
      </p>

      <button onClick={logout} style={styles.logoutBtn}>
        Logout
      </button>
    </div>
  );
}

const styles = {
  cardContainer: {
    display: "flex",
    gap: "16px",
    marginTop: "20px",
  },
  card: {
    flex: 1,
    background: "#fff",
    padding: "16px",
    borderRadius: "8px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  logoutBtn: {
    marginTop: "30px",
    padding: "10px 16px",
    background: "#ef4444",
    color: "white",
    border: "none",
    borderRadius: "6px",
    cursor: "pointer",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
    marginTop: "12px",
  },
  budgetBox: {
    background: "#fff",
    padding: "16px",
    borderRadius: "8px",
    marginTop: "12px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
  },
  budgetInfo: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "8px",
    fontWeight: 500,
  },
  progressBarBg: {
    width: "100%",
    height: "10px",
    background: "#e5e7eb",
    borderRadius: "6px",
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    borderRadius: "6px",
  },
};

export default Dashboard;
