import { useState } from "react";

export default function App() {
  const [input, setInput] = useState('["A->B","A->C","B->D"]');
  const [output, setOutput] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const API_URL = "https://bajaj-u59x.onrender.com/bfhl"; // 🔁 change this

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    setOutput(null);

    try {
      const data = JSON.parse(input);

      const res = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ data })
      });

      if (!res.ok) throw new Error("API Error");

      const json = await res.json();
      setOutput(json);
    } catch (err) {
      setError("Invalid input or server error");
    }

    setLoading(false);
  };

  return (
    <div style={styles.container}>
      <h1>SRM Full Stack Challenge</h1>

      <textarea
        style={styles.textarea}
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />

      <button onClick={handleSubmit} style={styles.button}>
        Submit
      </button>

      {loading && <p>Loading...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {output && (
        <pre style={styles.output}>
          {JSON.stringify(output, null, 2)}
        </pre>
      )}
    </div>
  );
}

const styles = {
  container: {
    maxWidth: "800px",
    margin: "40px auto",
    fontFamily: "Arial"
  },
  textarea: {
    width: "100%",
    height: "120px",
    padding: "10px",
    marginBottom: "10px"
  },
  button: {
    padding: "10px 20px",
    cursor: "pointer"
  },
  output: {
    background: "#f4f4f4",
    padding: "15px",
    marginTop: "20px",
    overflowX: "auto"
  }
};