import { useEffect, useState } from "react";
import api from "../api/api";

/**
 * Dashboard
 * - Shows summary, budget progress, recent transactions
 * - Username comes from backend (/me)
 * - Budget editable via settings popup (⚙️)
 */
function Dashboard() {
  // Core data
  const [summary, setSummary] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [username, setUsername] = useState("");

  // Budget
  const [budget, setBudget] = useState(0);
  const [budgetInput, setBudgetInput] = useState("");

  // UI state
  const [loading, setLoading] = useState(true);
  const [showBudgetModal, setShowBudgetModal] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  /**
   * Fetch all dashboard-related data in parallel
   */
  const fetchDashboardData = async () => {
    try {
      const [summaryRes, txnRes, settingsRes, meRes] = await Promise.all([
        api.get("/summary"),
        api.get("/transactions"),
        api.get("/settings"),
        api.get("/me"),
      ]);

      setSummary(summaryRes.data);
      setTransactions(txnRes.data.slice(0, 5)); // show only recent 5
      setBudget(settingsRes.data.monthly_budget);
      setBudgetInput(settingsRes.data.monthly_budget);
      setUsername(meRes.data.username);

      setLoading(false);
    } catch (err) {
      handleAuthError(err);
    }
  };

  /**
   * Handles expired / invalid token
   */
  const handleAuthError = (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
  };

  /**
   * Update monthly budget (called from modal)
   */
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
      setShowBudgetModal(false);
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

  /* -------- Budget Calculations -------- */
  const expense = summary.total_expense;
  const percentUsed =
    budget > 0
      ? Math.min(Math.round((expense / budget) * 100), 100)
      : 0;

  let barColor = "#2563eb"; // blue
  if (percentUsed >= 70 && percentUsed < 100) barColor = "#f59e0b"; // warning
  if (percentUsed >= 100) barColor = "#ef4444"; // exceeded

  return (
    <div style={styles.page}>
      {/* ================= HEADER ================= */}
      <div style={styles.header}>
        <h2 style={{ margin: 0 }}>Finance Tracker</h2>

        <div style={styles.headerRight}>
          <span style={styles.welcome}>
            Welcome, <strong>{username}</strong> 👋
          </span>

          {/* Settings icon → opens budget modal */}
          <button
            title="Budget Settings"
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

      {/* ================= BUDGET PROGRESS ================= */}
      <div style={styles.budgetCard}>
        <div style={styles.budgetHeader}>
          <h4>Monthly Budget Progress</h4>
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

        <p style={{ fontSize: "14px", marginTop: "8px" }}>
          {percentUsed}% of budget used
        </p>
      </div>

      {/* ================= SUMMARY CARDS ================= */}
      <div style={styles.cardContainer}>
        <div style={{ ...styles.card, borderLeft: "5px solid #2563eb" }}>
          <p>Balance</p>
          <h3>₹{summary.balance}</h3>
        </div>

        <div style={{ ...styles.card, borderLeft: "5px solid #16a34a" }}>
          <p>Income</p>
          <h3 style={{ color: "#16a34a" }}>+₹{summary.total_income}</h3>
        </div>

        <div style={{ ...styles.card, borderLeft: "5px solid #dc2626" }}>
          <p>Expenses</p>
          <h3 style={{ color: "#dc2626" }}>-₹{summary.total_expense}</h3>
        </div>
      </div>

      {/* ================= RECENT TRANSACTIONS ================= */}
<div style={styles.transactionCard}>
  <h3 style={{ marginBottom: "12px" }}>Recent Transactions</h3>

  <table style={styles.table}>
    <thead>
      <tr>
        <th style={styles.th}>Category</th>
        <th style={styles.th}>Description</th>
        <th style={{ ...styles.th, textAlign: "right" }}>Amount</th>
      </tr>
    </thead>

    <tbody>
      {transactions.length === 0 ? (
        <tr>
          <td colSpan="3" style={{ textAlign: "center", padding: "16px" }}>
            No transactions yet
          </td>
        </tr>
      ) : (
        transactions.map((t) => (
          <tr key={t.id} style={styles.tr}>
            {/* CATEGORY + DATE */}
            <td style={styles.td}>
              <div>
                <span style={styles.categoryChip}>{t.category}</span>
                <div style={styles.txnDate}>
                  {new Date(t.occurred_at).toLocaleDateString()} ·{" "}
                  {new Date(t.occurred_at).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </td>

            {/* DESCRIPTION */}
            <td style={styles.td}>
              {t.description || "-"}
            </td>

            {/* AMOUNT */}
            <td
              style={{
                ...styles.td,
                textAlign: "right",
                fontWeight: 600,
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

  {/* VIEW ALL BUTTON */}
  <div style={{ marginTop: "16px", textAlign: "right" }}>
    <button
      onClick={() => (window.location.href = "/transactions")}
      style={styles.viewAllBtn}
    >
      View all transactions →
    </button>
  </div>
</div>


      {/* ================= BUDGET MODAL ================= */}
      {showBudgetModal && (
        <div style={styles.modalOverlay}>
          <div style={styles.modal}>
            <h3>Set Monthly Budget</h3>

            <input
              type="number"
              value={budgetInput}
              onChange={(e) => setBudgetInput(e.target.value)}
              placeholder="Enter budget"
              style={styles.modalInput}
            />

            <div style={styles.modalActions}>
              <button onClick={updateBudget} style={styles.saveBtn}>
                Save
              </button>
              <button
                onClick={() => setShowBudgetModal(false)}
                style={styles.cancelBtn}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= STYLES ================= */

const styles = {
  page: {
    padding: "24px",
    background: "#f8fafc",
    minHeight: "100vh",
  },
  header: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "24px",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  welcome: {
    fontSize: "14px",
    color: "#555",
  },
  settingsBtn: {
    background: "#e5e7eb",
    border: "none",
    padding: "6px 10px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  logoutBtn: {
    background: "#fee2e2",
    color: "#b91c1c",
    border: "none",
    padding: "6px 12px",
    borderRadius: "6px",
    cursor: "pointer",
  },
  budgetCard: {
    background: "#fff",
    padding: "10px",
    borderRadius: "14px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.05)",
    marginBottom: "10px",
  },
  budgetHeader: {
    display: "flex",
    justifyContent: "space-between",
    marginBottom: "10px",
    fontWeight: 500,
  },
  progressBarBg: {
    width: "100%",
    height: "10px",
    background: "#e5e7eb",
    borderRadius: "8px",
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
  },
  cardContainer: {
    display: "flex",
    gap: "16px",
    marginBottom: "14px",
  },
  card: {
    flex: 1,
    background: "#fff",
    padding: "20px",
    borderRadius: "14px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.05)",
  },
  transactionCard: {
    background: "#fff",
    padding: "20px",
    borderRadius: "14px",
    boxShadow: "0 8px 20px rgba(0,0,0,0.05)",
  },
  table: {
    width: "100%",
    borderCollapse: "collapse",
  },
  categoryChip: {
    background: "#e5e7eb",
    padding: "4px 8px",
    borderRadius: "999px",
    fontSize: "12px",
  },
  modalOverlay: {
    position: "fixed",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    background: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  modal: {
    background: "#fff",
    padding: "20px",
    borderRadius: "10px",
    width: "300px",
  },
  modalInput: {
    width: "100%",
    padding: "8px",
    marginTop: "10px",
  },
  modalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: "8px",
    marginTop: "16px",
  },
  saveBtn: {
    background: "#2563eb",
    color: "white",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
  },
  cancelBtn: {
    background: "#e5e7eb",
    border: "none",
    padding: "8px 12px",
    borderRadius: "6px",
  },
  th: {
  textAlign: "left",
  paddingBottom: "10px",
  color: "#6b7280",
  fontSize: "13px",
},

tr: {
  borderTop: "1px solid #e5e7eb",
},

td: {
  padding: "12px 0",
  verticalAlign: "top",
},

txnDate: {
  fontSize: "12px",
  color: "#6b7280",
  marginTop: "4px",
},

viewAllBtn: {
  background: "#f1f5f9",
  border: "1px solid #e5e7eb",
  padding: "8px 14px",
  borderRadius: "8px",
  cursor: "pointer",
  fontSize: "14px",
},

};

export default Dashboard;
