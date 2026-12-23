-- Restrict direct API execution of trigger-only SECURITY DEFINER functions.
revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.bump_conversation_on_message() from public, anon, authenticated;
