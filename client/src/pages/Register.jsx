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

export default function Register() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (event) => {
    event.preventDefault();
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/register`, {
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
        const firstError = data.errors?.[0]?.msg;
        throw new Error(firstError || data.error || "Registration failed");
      }

      notifications.show({
        title: "Success",
        message: "Account created successfully"
      });

      navigate("/login");
    } catch (error) {
      notifications.show({
        color: "red",
        title: "Registration failed",
        message: error.message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Stack mt="md">
      <Title order={2}>Register</Title>

      <Paper withBorder shadow="sm" radius="md" p="lg" maw={450}>
        <form onSubmit={handleRegister}>
          <Stack>
            <TextInput
              label="Username"
              placeholder="Choose a username"
              value={username}
              onChange={(event) => setUsername(event.currentTarget.value)}
              required
            />

            <PasswordInput
              label="Password"
              placeholder="Choose a password"
              value={password}
              onChange={(event) => setPassword(event.currentTarget.value)}
              required
            />

            <Button type="submit" loading={loading}>
              Register
            </Button>

            <Text size="sm">
              Already have an account? <Link to="/login">Login</Link>
            </Text>
          </Stack>
        </form>
      </Paper>
    </Stack>
  );
}