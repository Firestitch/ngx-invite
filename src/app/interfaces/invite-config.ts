export interface FsInviteConfig {
  apiUrl?: string;
  /**
   * An email that already has an account signs in with a one-time code sent
   * to it (the sign-in's code screen, @firestitch/signin), not its password.
   */
  oneTimeCode?: boolean;
  /**
   * The email of the person signed in, or null: someone signed in is offered
   * to accept the invite as themselves.
   */
  signedInEmail?: () => string | null;
}
