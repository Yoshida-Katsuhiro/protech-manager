import { useState, useEffect, useCallback } from 'react';
import Login from "./Login";
import Signup from './Signup';

import Rooms from './Rooms';
import Buildings from './Buildings';
import Bar from './Bar';
import Title from './Title';

import RoomViewer from './RoomViewer';
import BuildingViewer from './BuildingViewer';

import RoomsForm from './RoomsForm';
import BuildingForm from './BuildingForm';

import RoomComplie from './RoomComplie';
import BuildingComplie from './BuildingComplie';

const API_URL = import.meta.env.VITE_API_BASE_URL + '/api';




export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('user');
    return saved ? JSON.parse(saved) : null;
  });

  const [switchForm, setSwitchForm] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [view, setView] = useState("login");
  const [condition, setCondition] = useState("home");

  const [roomId, setRoomId] = useState(0);
  const [buildingId, setBuildingId] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [rooms, setRooms] = useState([]);
  const [buildings, setBuildings] = useState([]);

  const fetchRooms = useCallback(async (sort = 'newest') => {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/rooms?sort=${sort}`);
      const data = await response.json();
      setRooms(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("部屋取得エラー:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // --- 建物専用の取得関数 ---
  const fetchBuildings = useCallback(async (sort = 'newest') => {
    setLoading(true);
    try {
      // 建物も同様に sort パラメータを送れるようにしておく
      const response = await fetch(`${API_URL}/buildings?sort=${sort}`);
      const data = await response.json();
      setBuildings(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("建物取得エラー:", err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      fetchRooms();
      fetchBuildings();
    }
  }, [user, fetchRooms, fetchBuildings]);

  const handleLoginSuccess = (data) => {
    localStorage.setItem('user', JSON.stringify(data));
    setUser(data);
    setCondition("home")
  };

  const roomView = (roomId) => {
    setCondition("roomView");
    setRoomId(roomId)
  }

  const roomCompile = (roomId) => {
    setCondition("roomCompile");
    setRoomId(roomId)
  }

  const buildingView = (buildingId) => {
    setCondition("buildingView");
    setBuildingId(buildingId)
  }

  const buildingComplie = (buildingId) => {
    setCondition("buildingCompile");
    setBuildingId(buildingId)
  }

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setCondition("")
  };

  const openRoomsForm = () => {
    setSwitchForm("rooms")
    setIsModalOpen(true)
  }

  const openBuilingsForm = () => {
    setSwitchForm("buildings")
    setIsModalOpen(true)
  }

  const deleteRoomFromState = (roomId) => {
    setRooms(prevRooms => prevRooms.filter(r => r.id !== roomId));
  };

  const deleteBuildingFromState = (buildingId) => {
    setBuildings(prevBuilding => prevBuilding.filter(b => b.id !== buildingId));
    setRooms(prevRooms => prevRooms.filter(r => r.building_id !== buildingId));
  };


  if (!user) {
    return view === "login" ? (
      <Login handleLoginSuccess={handleLoginSuccess} onSwitch={() => setView("signup")} />
    ) : (
      <Signup onSwitch={() => setView("login")} />
    );
  }




  if (user) {

    if (condition == "home") {
      return (
        <div className="min-h-screen bg-slate-50 font-sans">
          <Bar handleLogout={handleLogout} user={user} />
          <main>
            <Title property={"部屋"} user={user} openForm={openRoomsForm} />

            <section className="py-8">
              <Rooms rooms={rooms} buildings={buildings} error={error} loading={loading}
               roomView={roomView} fetchRooms={fetchRooms}/>
            </section>

            <Title property={"建物"} user={user} openForm={openBuilingsForm} />
            <section className="py-8">
              <Buildings buildings={buildings} error={error} loading={loading}
                buildingView={buildingView} fetchBuildings={fetchBuildings}/>
            </section>


            {isModalOpen && (
              <>
                {switchForm === "buildings" && <BuildingForm setIsModalOpen={setIsModalOpen} />}
                {switchForm === "rooms" && <RoomsForm setIsModalOpen={setIsModalOpen} />}
              </>
            )}
          </main>
        </div>
      );
    }

    if (condition == "roomView") {
      const selectedRoom = rooms.find(r => r.id === roomId);
      const building = selectedRoom ? buildings.find(b => b.id === selectedRoom.building_id) : null;

      return <RoomViewer room={selectedRoom} building={building} user={user}
        onBack={() => setCondition("home")} deleteRoomFromState={deleteRoomFromState}
        roomCompile={roomCompile} />
    }
    if (condition == "buildingView") {

      const building = buildings.find(b => b.id === buildingId);

      return <BuildingViewer onBack={() => setCondition("home")} building={building} user={user}
        deleteBuildingFromState={deleteBuildingFromState} buildingComplie={buildingComplie} />
    }

    if (condition == "roomCompile") {
      const selectedRoom = rooms.find(r => r.id === roomId);

      if (!selectedRoom) {
        return <div className="p-8 text-center">読み込み中...</div>;
      }

      const building = buildings.find(b => b.id === selectedRoom.building_id) || {};

      return <RoomComplie room={selectedRoom} building={building} user={user}
        onBack={() => setCondition("roomView")} />
    }

    if (condition == "buildingCompile") {
      const selectedBuilding = buildings.find(b => b.id === buildingId);

      if (!selectedBuilding) {
        return <div className="p-8 text-center">読み込み中...</div>;
      }

      return <BuildingComplie building={selectedBuilding} user={user}
        onBack={() => setCondition("buildingView")} />
    }
  }
};