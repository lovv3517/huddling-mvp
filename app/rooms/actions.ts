"use server";

// "로그아웃" 버튼을 누르면 서버에서 실행돼요.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
