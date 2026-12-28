import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { AppShell, Group, Button, Title, Container } from "@mantine/core";

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const token = localStorage.getItem("jwt");

  const navigateOrRefresh = (path) => {
    if (location.pathname === path) {
      navigate(0);
      return;
    }

    navigate(path);
  };

  const handleLogout = () => {
    localStorage.removeItem("jwt");
    navigate("/login");
  };

  return (
    <AppShell header={{ height: 70 }} padding="md">
      <AppShell.Header>
        <Container
          size="lg"
          h="100%"
          style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
        >
          <Button variant="subtle" p={0} onClick={() => navigateOrRefresh("/")}>
            <Title order={3}>personal-MDB</Title>
          </Button>

          <Group>
            <Button onClick={() => navigateOrRefresh("/")} variant="subtle">
              Browse Movies
            </Button>

            <Button onClick={() => navigateOrRefresh("/my-movies")} variant="subtle">
              My Movies
            </Button>

            {!token && (
              <>
                <Button onClick={() => navigateOrRefresh("/login")} variant="subtle">
                  Login
                </Button>
                <Button onClick={() => navigateOrRefresh("/register")} variant="subtle">
                  Register
                </Button>
              </>
            )}

            {token && (
              <>
                <Button onClick={() => navigateOrRefresh("/watchlater")} variant="subtle">
                  Watch Later
                </Button>

                <Button onClick={() => navigateOrRefresh("/watched")} variant="subtle">
                  Watched
                </Button>

                <Button color="red" variant="light" onClick={handleLogout}>
                  Logout
                </Button>
              </>
            )}
          </Group>
        </Container>
      </AppShell.Header>

      <AppShell.Main>
        <Container size="lg">
          <Outlet />
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
