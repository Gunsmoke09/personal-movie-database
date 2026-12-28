import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Title,
  Paper,
  TextInput,
  PasswordInput,
  Button,
  Stack,
  Text
} from "@mantine/core";
import { notifications } from "@mantine/notifications";

export default function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          username,
          password
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Login failed");
      }

      localStorage.setItem("jwt", data.token);

      notifications.show({
        title: "Success",
        message: "Logged in successfully"
      });

      navigate("/");
    } catch (error) {
      notifications.show({
        color: "red",
        title: "Login failed",
        message: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack mt="md">
      <Title order={2}>Login</Title>

      <Paper withBorder shadow="sm" radius="md" p="lg" maw={450}>
        <form onSubmit={handleLogin}>
          <Stack>
            <TextInput
              label="Username"
              placeholder="Enter your username"
              value={username}
              onChange={(event) => setUsername(event.currentTarget.value)}
              required
            />

            <PasswordInput
              label="Password"
              placeholder="Enter your password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
            />

            <Button type="submit" loading={loading}>
              Login
            </Button>

            <Text size="sm">
              Don&apos;t have an account? <Link to="/register">Register</Link>
            </Text>
          </Stack>
        </form>
      </Paper>
    </Stack>
  );
}