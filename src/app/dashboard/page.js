"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;
  const router = useRouter();

  // Decode token to get user info
  useEffect(() => {
    if (!token) {
      router.push("/login"); // redirect if not logged in
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split(".")[1])); // JWT payload
      setUser(payload);
    } catch (err) {
      console.log("Invalid token", err);
      localStorage.removeItem("token");
      router.push("/login");
    }
  }, [token, router]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    router.push("/login");
  };

  if (!user) return <div>Loading...</div>;

  return (
    <div>
      {/* Top Bar with Logout */}
      <div className="flex justify-between items-center p-4 bg-gray-100 border-b">
        <h1 className="text-xl font-bold">Welcome, {user.role}</h1>
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-3 py-1 rounded"
        >
          Logout
        </button>
      </div>

      {/* Role based dashboard */}
      {user.role === "doctor" ? (
        <DoctorDashboard user={user} token={token} />
      ) : (
        <PatientDashboard token={token} />
      )}
    </div>
  );
}

// -------------------- PATIENT DASHBOARD --------------------
function PatientDashboard({ token }) {
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState("");
  const [date, setDate] = useState("");

  // Fetch hospitals
  useEffect(() => {
    const fetchHospitals = async () => {
      try {
        const res = await axios.get("http://localhost:3001/patients/hospitals", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setHospitals(res.data);
      } catch (err) {
        console.log(err);
      }
    };
    fetchHospitals();
  }, [token]);

  // Fetch doctors when hospital changes
  useEffect(() => {
    if (!selectedHospital) return;
    const fetchDoctors = async () => {
      try {
        const res = await axios.get(
          `http://localhost:3001/patients/doctors/${selectedHospital}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        setDoctors(res.data);
      } catch (err) {
        console.log(err);
      }
    };
    fetchDoctors();
  }, [selectedHospital, token]);

  const bookAppointment = async () => {
    if (!selectedHospital || !selectedDoctor || !date) {
      alert("Please select hospital, doctor, and date");
      return;
    }
    try {
      const res = await axios.post(
        "http://localhost:3001/patients/book_appointment",
        {
          hospital_id: selectedHospital,
          doctor_id: selectedDoctor,
          date,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Appointment booked: " + JSON.stringify(res.data));
    } catch (err) {
      alert(err.response?.data?.error || "Booking failed");
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto mt-10">
      <h1 className="text-2xl font-bold mb-4">Patient Dashboard</h1>

      {/* Hospital Selection */}
      <div className="mb-4">
        <label className="block mb-1">Select Hospital:</label>
        <select
          className="border p-2 w-full"
          value={selectedHospital || ""}
          onChange={(e) => {
            setSelectedHospital(e.target.value);
            setSelectedDoctor("");
          }}
        >
          <option value="">--Select Hospital--</option>
          {hospitals.map((h) => (
            <option key={h.id} value={h.id}>
              {h.name}
            </option>
          ))}
        </select>
      </div>

      {/* Doctor Selection */}
      {doctors.length > 0 && (
        <div className="mb-4">
          <label className="block mb-1">Select Doctor:</label>
          <select
            className="border p-2 w-full"
            value={selectedDoctor}
            onChange={(e) => setSelectedDoctor(e.target.value)}
          >
            <option value="">--Select Doctor--</option>
            {doctors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Date Picker */}
      <div className="mb-4">
        <label className="block mb-1">Select Date & Time:</label>
        <input
          type="datetime-local"
          className="border p-2 w-full"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <button
        className="bg-green-500 text-white px-4 py-2 rounded"
        onClick={bookAppointment}
      >
        Book Appointment
      </button>
    </div>
  );
}

// -------------------- DOCTOR DASHBOARD --------------------
function DoctorDashboard({ user, token }) {
  const [appointments, setAppointments] = useState([]);

  const fetchAppointments = async () => {
    try {
      const res = await axios.get(
        `http://localhost:3001/doctors/${user.user_id}/appointments`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAppointments(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchAppointments();
  }, [user.user_id, token]);

  const updateAppointment = async (id, action) => {
    try {
      const res = await axios.post(
        `http://localhost:3001/doctors/${id}/${action}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert(`Appointment ${action}ed!`);
      fetchAppointments();
    } catch (err) {
      alert(err.response?.data?.error || "Action failed");
    }
  };

  return (
    <div className="p-4 max-w-md mx-auto mt-10">
      <h1 className="text-2xl font-bold mb-4">Doctor Dashboard</h1>
      <ul>
        {appointments.map((a) => (
          <li key={a.id} className="mb-2 border p-2 rounded">
            <div>Patient ID: {a.patient_id}</div>
            <div>Date: {new Date(a.date).toLocaleString()}</div>
            <div>Status: {a.status}</div>
            {a.status === "pending" && (
              <div className="mt-2">
                <button
                  className="bg-blue-500 text-white px-2 py-1 rounded mr-2"
                  onClick={() => updateAppointment(a.id, "accept")}
                >
                  Accept
                </button>
                <button
                  className="bg-red-500 text-white px-2 py-1 rounded"
                  onClick={() => updateAppointment(a.id, "cancel")}
                >
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
