import { useEffect, useState } from "react";
import api from "../api/api";

function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [username, setUsername] = useState("");
  const [budget, setBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState("");
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showBudgetModal, setShowBudgetModal] = useState(false);
  const [showAddTxModal, setShowAddTxModal] = useState(false);

  // Add Transaction Form state
  const [form, setForm] = useState({
    amount: "",
    type: "EXPENSE",
    category: "",
    description: "",
    occurred_date: new Date().toISOString().split("T")[0],
  });

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Logic to fetch current month data specifically
      const now = new Date();
      const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
        .toISOString()
        .split("T")[0];
      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0)
        .toISOString()
        .split("T")[0];

      const [summaryRes, txnRes, settingsRes, meRes] = await Promise.all([
        api.get("/summary", {
          params: { start_date: firstDay, end_date: lastDay },
        }),
        api.get("/transactions", {
          params: { start_date: firstDay, end_date: lastDay },
        }),
        api.get("/settings"),
        api.get("/me"),
      ]);

      setSummary(summaryRes.data);
      setTransactions(txnRes.data.slice(0, 5));
      setBudget(settingsRes.data.monthly_budget);
      setBudgetInput(settingsRes.data.monthly_budget);
      setUsername(meRes.data.username);
      setLoading(false);
    } catch (err) {
      handleAuthError(err);
    }
  };

  const handleAuthError = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
  };

  const updateBudget = async () => {
    if (!budgetInput || budgetInput <= 0)
      return alert("Budget must be a positive number");
    try {
      const res = await api.put("/settings", {
        monthly_budget: Number(budgetInput),
      });
      setBudget(res.data.monthly_budget);
      setShowBudgetModal(false);
    } catch {
      alert("Failed to update budget");
    }
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post("/transactions", form);
      setShowAddTxModal(false);
      setForm({ ...form, amount: "", description: "", category: "" });
      fetchDashboardData(); // Refresh current month data immediately
    } catch (err) {
      alert(err.response?.data?.detail || "Failed to add transaction");
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  if (loading) return <p style={{ padding: 20 }}>Loading dashboard...</p>;

  const expense = summary.total_expense;
  const percentUsed =
    budget > 0 ? Math.min(Math.round((expense / budget) * 100), 100) : 0;
  let barColor = "#2563eb";
  if (percentUsed >= 70) barColor = "#f59e0b";
  if (percentUsed >= 100) barColor = "#ef4444";

  return (
    <div style={styles.page}>
      {/* HEADER */}
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>Finance Tracker</h2>
        <div style={styles.headerRight}>
          <span style={styles.welcome}>
            Welcome, <strong>{username}</strong> 👋
          </span>
          <button
            title="Settings"
            style={styles.settingsBtn}
            onClick={() => setShowBudgetModal(true)}
          >
            ⚙️
          </button>
          <button onClick={logout} style={styles.logoutBtn}>
            Logout
          </button>
        </div>
      </div>

      {/* BUDGET PROGRESS */}
      <div style={styles.budgetCard}>
        <div style={styles.budgetHeader}>
          <h4 style={{ margin: 0 }}>Monthly Budget Progress</h4>
          <span>
            ₹{expense} / ₹{budget}
          </span>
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
        <p style={{ fontSize: "14px", marginTop: "8px", color: "#64748b" }}>
          {percentUsed}% of budget used
        </p>
      </div>

      {/* SUMMARY CARDS */}
      <div style={styles.cardContainer}>
        
        <div style={{ ...styles.card, borderLeft: "5px solid #16a34a" }}>
          <p style={styles.cardLabel}>Income</p>
          <h3 style={{ ...styles.cardVal, color: "#16a34a" }}>
            +₹{summary.total_income}
          </h3>
        </div>
        <div style={{ ...styles.card, borderLeft: "5px solid #dc2626" }}>
          <p style={styles.cardLabel}>Expenses</p>
          <h3 style={{ ...styles.cardVal, color: "#dc2626" }}>
            -₹{summary.total_expense}
          </h3>
        </div>
        <div style={{ ...styles.card, borderLeft: "5px solid #2563eb" }}>
          <p style={styles.cardLabel}>Balance</p>
          <h3 style={styles.cardVal}>₹{summary.balance}</h3>
        </div>
      </div>

      {/* CENTERED ADD BUTTON */}
      <div
        style={{
          marginBottom: "25px",
          padding: "10px",
          display: "flex",
          justifyContent: "center",
        }}
      >
        <button
          onClick={() => setShowAddTxModal(true)}
          style={styles.addTxBtnDashboard}
        >
          + Add Transaction
        </button>
      </div>
      {/* RECENT TRANSACTIONS */}
      <div style={styles.transactionCard}>
        <h3 style={{ marginBottom: "16px" }}>Recent Transactions</h3>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Description</th>
              <th style={{ ...styles.th, textAlign: "right" }}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.length === 0 ? (
              <tr>
                <td
                  colSpan="4"
                  style={{
                    textAlign: "center",
                    padding: "30px",
                    color: "#94a3b8",
                  }}
                >
                  No transactions found this month.
                </td>
              </tr>
            ) : (
              transactions.map((t) => (
                <tr key={t.id} style={styles.tr}>
                  <td style={styles.td}>
                    <span
                      style={
                        t.type === "INCOME"
                          ? styles.badgeIncome
                          : styles.badgeExpense
                      }
                    >
                      {t.type}
                    </span>
                  </td>
                  <td style={styles.td}>
                    <span style={styles.categoryChip}>{t.category}</span>
                    <div style={styles.txnDate}>
                      {new Date(t.occurred_at).toLocaleDateString()}
                    </div>
                  </td>
                  <td style={styles.td}>{t.description || "-"}</td>
                  <td
                    style={{
                      ...styles.td,
                      textAlign: "right",
                      fontWeight: 700,
                      color: t.type === "INCOME" ? "#16a34a" : "#dc2626",
                    }}
                  >
                    {t.type === "INCOME" ? "+" : "-"}₹{t.amount}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        <div style={{ marginTop: "20px", textAlign: "right" }}>
          <button
            onClick={() => (window.location.href = "/transactions")}
            style={styles.viewAllBtn}
          >
            View all transactions →
          </button>
        </div>
      </div>

      {/* MODALS */}
      {showBudgetModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3 style={{ marginTop: 0 }}>Set Monthly Budget</h3>
            <input
              type="number"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              style={styles.modalInput}
            />
            <div style={styles.modalActions}>
              <button
                onClick={() => setShowBudgetModal(false)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
              <button onClick={updateBudget} style={styles.saveBtn}>
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddTxModal && (
        <div style={styles.modalOverlay}>
          <div style={{ ...styles.modal, width: "450px" }}>
            <h3 style={{ marginTop: 0 }}>Add Transaction</h3>
            <form onSubmit={handleAddSubmit} style={styles.addTxForm}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Amount</label>
                <input
                  type="number"
                  step="0.01"
                  style={styles.modalInput}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                  required
                />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Type</label>
                <select
                  style={styles.modalInput}
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
              </div>
              <div style={{ ...styles.inputGroup, gridColumn: "span 2" }}>
                <label style={styles.label}>Category</label>
                <select
                  style={styles.modalInput}
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value })
                  }
                  required
                >
                  <option value="">Select Category</option>
                  <option value="food">Food</option>
                  <option value="bills">Bills</option>
                  <option value="travel">Travel</option>
                  <option value="salary">Salary</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div style={{ ...styles.inputGroup, gridColumn: "span 2" }}>
                <label style={styles.label}>Description</label>
                <input
                  style={styles.modalInput}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  placeholder="Optional notes"
                />
              </div>
              <div style={styles.modalActions}>
                <button
                  type="button"
                  onClick={() => setShowAddTxModal(false)}
                  style={styles.cancelBtn}
                >
                  Cancel
                </button>
                <button type="submit" style={styles.saveBtn}>
                  Add
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    padding: "30px",
    background: "#f8fafc",
    minHeight: "100vh",
    fontFamily: "'Inter', sans-serif",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "30px",
  },
  headerRight: { display: "flex", alignItems: "center", gap: "15px" },
  welcome: { fontSize: "14px", color: "#64748b" },
  settingsBtn: {
    background: "#e2e8f0",
    border: "none",
    padding: "8px 12px",
    borderRadius: "8px",
    cursor: "pointer",
  },
  logoutBtn: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "8px 16px",
    borderRadius: "8px",
    cursor: "pointer",
    fontWeight: "600",
  },
  budgetCard: {
    background: "#fff",
    padding: "20px",
    borderRadius: "16px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
    marginBottom: "20px",
  },
  budgetHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "12px",
    fontSize: "15px",
  },
  progressBarBg: {
    width: "100%",
    height: "12px",
    background: "#e2e8f0",
    borderRadius: "10px",
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", transition: "width 0.5s ease-in-out" },
  cardContainer: { display: "flex", gap: "20px", marginBottom: "25px" },
  card: {
    flex: 1,
    background: "#fff",
    padding: "24px",
    borderRadius: "16px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },
  cardLabel: {
    margin: "0 0 8px 0",
    color: "#64748b",
    fontSize: "14px",
    fontWeight: "600",
  },
  cardVal: { margin: 0, fontSize: "24px", fontWeight: "800" },
  transactionCard: {
    background: "#fff",
    padding: "24px",
    borderRadius: "16px",
    boxShadow: "0 4px 15px rgba(0,0,0,0.05)",
  },
  table: { width: "100%", borderCollapse: "collapse" },
  th: {
    textAlign: "left",
    paddingBottom: "15px",
    color: "#94a3b8",
    fontSize: "12px",
    textTransform: "uppercase",
    letterSpacing: "0.5px",
  },
  tr: { borderTop: "1px solid #f1f5f9" },
  td: { padding: "16px 8px", verticalAlign: "middle" },
  categoryChip: {
    background: "#f1f5f9",
    color: "#475569",
    padding: "4px 10px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },
  txnDate: { fontSize: "11px", color: "#94a3b8", marginTop: "4px" },
  viewAllBtn: {
    background: "#f8fafc",
    border: "1px solid #e2e8f0",
    padding: "10px 18px",
    borderRadius: "10px",
    cursor: "pointer",
    fontSize: "13px",
    fontWeight: "600",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.5)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1000,
    backdropFilter: "blur(2px)",
  },
  modal: {
    background: "#fff",
    padding: "30px",
    borderRadius: "20px",
    width: "350px",
  },
  modalInput: {
    width: "100%",
    padding: "12px",
    marginTop: "8px",
    borderRadius: "8px",
    border: "1px solid #e2e8f0",
    outline: "none",
    boxSizing: "border-box",
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "10px",
    marginTop: "24px",
  },
  saveBtn: {
    background: "#2563eb",
    color: "white",
    border: "none",
    padding: "10px 20px",
    borderRadius: "8px",
    fontWeight: "600",
  },
  cancelBtn: {
    background: "#f1f5f9",
    color: "#64748b",
    border: "none",
    padding: "10px 20px",
    borderRadius: "8px",
    fontWeight: "600",
  },
  addTxForm: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: "15px" },
  inputGroup: { display: "flex", flexDirection: "column" },
  label: { fontSize: "12px", fontWeight: "bold", color: "#64748b" },
  addTxBtnDashboard: {
    minWidth: "220px",
    padding: "12px 30px",
    backgroundColor: "#00b894",
    color: "white",
    border: "none",
    borderRadius: "12px",
    fontSize: "15px",
    fontWeight: "bold",
    cursor: "pointer",
    boxShadow: "0 4px 12px rgba(0, 184, 148, 0.2)",
  },
  badgeIncome: {
    backgroundColor: "#e6fffb",
    color: "#00b894",
    padding: "4px 8px",
    borderRadius: "6px",
    fontSize: "11px",
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  badgeExpense: {
    backgroundColor: "#fff5f5",
    color: "#ff7675",
    padding: "4px 8px",
    borderRadius: "6px",
    fontSize: "11px",
    fontWeight: "bold",
    textTransform: "uppercase",
  },
};

export default Dashboard;
