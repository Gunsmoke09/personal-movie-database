import { Routes, Route } from "react-router-dom";

import Layout from "./pages/Layout";
import Home from "./pages/Home";
import Login from "./pages/Login";
import Register from "./pages/Register";
import MyMovies from "./pages/MyMovies";
import MovieDetail from "./pages/MovieDetail";
import WatchLater from "./pages/WatchLater";
import Watched from "./pages/Watched";
import NoPage from "./pages/NoPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="my-movies" element={<MyMovies />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="movies/:id" element={<MovieDetail />} />
        <Route path="watchlater" element={<WatchLater />} />
        <Route path="watched" element={<Watched />} />
        <Route path="*" element={<NoPage />} />
      </Route>
    </Routes>
  );
}
