import { useEffect, useState } from "react";
import api from "../api/api";

function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");

  // Helper to prevent UTC timezone shifts when setting dates
  const formatDateForInput = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const getCurrentMonthRange = () => {
    const now = new Date();
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    return { start: formatDateForInput(firstDay), end: formatDateForInput(lastDay) };
  };

  const [dateRange, setDateRange] = useState(getCurrentMonthRange());

  const [form, setForm] = useState({
    amount: "",
    type: "EXPENSE",
    category: "",
    description: "",
    occurred_date: formatDateForInput(new Date()),
  });

  const fetchTransactions = (range = dateRange) => {
    api.get("/transactions", { 
      params: { start_date: range.start, end_date: range.end } 
    })
      .then((res) => setTransactions(res.data))
      .catch((err) => {
        if (err.response?.status === 401) window.location.href = "/login";
      });
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  // --- Logic: Search & Filter ---
  const filteredTransactions = transactions.filter((t) => {
    const search = searchTerm.toLowerCase();
    return (
      t.description?.toLowerCase().includes(search) ||
      t.category?.toLowerCase().includes(search)
    );
  });

  const summary = filteredTransactions.reduce(
    (acc, curr) => {
      const amt = parseFloat(curr.amount);
      if (curr.type === "INCOME") acc.income += amt;
      else acc.expense += amt;
      acc.balance = acc.income - acc.expense;
      return acc;
    },
    { income: 0, expense: 0, balance: 0 }
  );

  const resetAll = () => {
    const defaultRange = getCurrentMonthRange();
    setSearchTerm("");
    setDateRange(defaultRange);
    fetchTransactions(defaultRange);
  };

  // Fixed Edit Modal Opener
  const openEditModal = (t) => {
    setEditingId(t.id);
    setForm({
      amount: t.amount,
      type: t.type,
      category: t.category,
      description: t.description || "",
      occurred_date: t.occurred_at.split("T")[0],
    });
    setIsModalOpen(true);
  };

  // Fixed Submit Logic for both Add and Update
  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        // Update existing transaction
        await api.put(`/transactions/${editingId}`, form);
      } else {
        // Add new (if needed, though button removed from this page)
        await api.post("/transactions", form);
      }
      setIsModalOpen(false);
      setEditingId(null);
      fetchTransactions();
    } catch (err) {
      alert(err.response?.data?.detail || "Operation failed");
    }
  };

  const deleteTransaction = async (id) => {
    if (!window.confirm("Delete this transaction?")) return;
    await api.delete(`/transactions/${id}`);
    fetchTransactions();
  };

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <div>
          <h2 style={styles.title}>Transactions</h2>
          <p style={styles.subtitle}>Viewing activity for this period</p>
        </div>
        {/* ADD NEW BUTTON REMOVED AS REQUESTED */}
      </header>

      <section style={styles.filterCard}>
        <div style={styles.filterRow}>
          <div style={styles.searchWrapper}>
            <span style={styles.searchIcon}>🔍</span>
            <input 
              type="text" 
              placeholder="Search by description or category..." 
              style={styles.searchInput}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div style={styles.dateGroup}>
            <input 
              type="date" 
              style={styles.dateInput} 
              value={dateRange.start} 
              onChange={(e) => setDateRange({...dateRange, start: e.target.value})} 
            />
            <span style={{color: '#b2bec3'}}>to</span>
            <input 
              type="date" 
              style={styles.dateInput} 
              value={dateRange.end} 
              onChange={(e) => setDateRange({...dateRange, end: e.target.value})} 
            />
            <button onClick={() => fetchTransactions()} style={styles.applyBtn}>Apply</button>
          </div>

          <button onClick={resetAll} style={styles.resetBtn}>Reset</button>
        </div>

        <div style={styles.summaryGrid}>
          <div style={styles.summaryCard}>
            <span style={styles.sumLabel}>Income</span>
            <span style={{...styles.sumValue, color: '#00b894'}}>+ ₹{summary.income.toFixed(2)}</span>
          </div>
          <div style={styles.summaryCard}>
            <span style={styles.sumLabel}>Expenses</span>
            <span style={{...styles.sumValue, color: '#ff7675'}}>- ₹{summary.expense.toFixed(2)}</span>
          </div>
          <div style={styles.summaryCard}>
            <span style={styles.sumLabel}>Net Balance</span>
            <span style={{...styles.sumValue, color: '#2d3436'}}>₹{summary.balance.toFixed(2)}</span>
          </div>
        </div>
      </section>

      <div style={styles.tableCard}>
        <table style={styles.table}>
          <thead>
            <tr>
              <th style={styles.th}>Type</th>
              <th style={styles.th}>Category</th>
              <th style={styles.th}>Amount</th>
              <th style={styles.th}>Description</th>
              <th style={styles.th}>Date</th>
              <th style={styles.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((t) => (
              <tr key={t.id}>
                <td style={styles.td}>
                  <span style={t.type === "INCOME" ? styles.badgeIncome : styles.badgeExpense}>{t.type}</span>
                </td>
                <td style={styles.td}><span style={styles.categoryTag}>{t.category}</span></td>
                <td style={{ ...styles.td, fontWeight: "600" }}>₹{parseFloat(t.amount).toFixed(2)}</td>
                <td style={{ ...styles.td, color: "#636e72", fontSize: "14px" }}>{t.description}</td>
                <td style={styles.td}>{new Date(t.occurred_at).toLocaleDateString()}</td>
                <td style={styles.td}>
                  <button onClick={() => openEditModal(t)} style={styles.iconBtnEdit}>Edit</button>
                  <button onClick={() => deleteTransaction(t.id)} style={styles.iconBtnDel}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Edit Modal (re-used for updates) */}
      {isModalOpen && (
        <div style={styles.modalOverlay}>
          <div style={styles.modalContent}>
            <h3>Edit Transaction</h3>
            <form onSubmit={handleSubmit} style={styles.modalForm}>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Amount</label>
                <input type="number" step="0.01" style={styles.input} value={form.amount} onChange={(e)=>setForm({...form, amount: e.target.value})} required />
              </div>
              <div style={styles.inputGroup}>
                <label style={styles.label}>Type</label>
                <select style={styles.input} value={form.type} onChange={(e)=>setForm({...form, type: e.target.value})}>
                  <option value="EXPENSE">Expense</option>
                  <option value="INCOME">Income</option>
                </select>
              </div>
              <div style={{...styles.inputGroup, gridColumn: 'span 2'}}>
                <label style={styles.label}>Description</label>
                <input style={styles.input} value={form.description} onChange={(e)=>setForm({...form, description: e.target.value})} />
              </div>
              <div style={styles.modalActions}>
                <button type="button" onClick={() => setIsModalOpen(false)} style={styles.cancelBtn}>Cancel</button>
                <button type="submit" style={styles.saveBtn}>Update</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  // ... (Keep existing styles from previous response)
  container: { padding: "40px", backgroundColor: "#f8f9fa", minHeight: "100vh", fontFamily: "'Inter', sans-serif" },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' },
  title: { margin: 0, fontSize: '28px', fontWeight: '800', color: '#1a1a1a' },
  subtitle: { color: '#636e72', margin: '4px 0 0' },
  filterCard: { backgroundColor: "#fff", padding: "24px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.04)", marginBottom: '30px' },
  filterRow: { display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap', marginBottom: '24px' },
  searchWrapper: { position: 'relative', flex: 1, minWidth: '250px' },
  searchIcon: { position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '14px' },
  searchInput: { width: '100%', padding: '12px 12px 12px 40px', borderRadius: '12px', border: '1px solid #e1e4e8', outline: 'none', fontSize: '14px', backgroundColor: '#f9fafb' },
  dateGroup: { display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#f9fafb', padding: '6px 12px', borderRadius: '12px', border: '1px solid #e1e4e8' },
  dateInput: { border: 'none', background: 'none', outline: 'none', fontSize: '14px', color: '#2d3436', cursor: 'pointer' },
  applyBtn: { padding: '8px 16px', backgroundColor: '#2d3436', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '13px', fontWeight: '600' },
  resetBtn: { background: 'none', border: 'none', color: '#0984e3', cursor: 'pointer', fontWeight: '600', fontSize: '14px' },
  summaryGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', borderTop: '1px solid #f1f2f6', paddingTop: '24px' },
  summaryCard: { textAlign: 'center', padding: '10px' },
  sumLabel: { display: 'block', fontSize: '12px', fontWeight: '700', color: '#b2bec3', textTransform: 'uppercase', marginBottom: '4px' },
  sumValue: { fontSize: '22px', fontWeight: '800' },
  tableCard: { backgroundColor: "#fff", padding: "10px", borderRadius: "20px", boxShadow: "0 10px 30px rgba(0,0,0,0.04)" },
  table: { width: "100%", borderCollapse: "collapse" },
  th: { textAlign: "left", padding: "15px", borderBottom: "2px solid #f1f2f6", color: "#b2bec3", fontSize: '12px', textTransform: 'uppercase' },
  td: { padding: "15px", borderBottom: "1px solid #f1f2f6" },
  badgeIncome: { backgroundColor: "#e6fffb", color: "#00b894", padding: "6px 12px", borderRadius: "6px", fontSize: "12px", fontWeight: "bold" },
  badgeExpense: { backgroundColor: "#fff5f5", color: "#ff7675", padding: "6px 12px", borderRadius: "6px", fontSize: "12px", fontWeight: "bold" },
  categoryTag: { backgroundColor: '#f1f2f6', color: '#636e72', padding: '4px 10px', borderRadius: '20px', fontSize: '12px' },
  iconBtnEdit: { background: 'none', border: 'none', color: '#0984e3', cursor: 'pointer', fontWeight: '600', marginRight: '10px' },
  iconBtnDel: { background: 'none', border: 'none', color: '#ff7675', cursor: 'pointer', fontWeight: '600' },
  modalOverlay: { position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 },
  modalContent: { backgroundColor: 'white', padding: '30px', borderRadius: '12px', width: '400px' },
  modalForm: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' },
  modalActions: { gridColumn: 'span 2', display: 'flex', justifyContent: 'flex-end', gap: '10px' },
  cancelBtn: { padding: '10px 20px', border: '1px solid #ddd', background: 'none', borderRadius: '6px', cursor: 'pointer' },
  saveBtn: { padding: '10px 20px', backgroundColor: '#00b894', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' },
  inputGroup: { display: 'flex', flexDirection: 'column', gap: '5px' },
  label: { fontSize: '12px', fontWeight: 'bold' },
  input: { padding: '10px', borderRadius: '6px', border: '1px solid #ddd' }
};

export default Transactions;