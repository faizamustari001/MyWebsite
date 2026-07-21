import { getChatGPTUser } from "./chatgpt-auth";
import DashboardClient from "./DashboardClient";
import AuthLanding from "./AuthLanding";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();
  return user ? <DashboardClient authenticatedUser={user} /> : <AuthLanding />;
}
