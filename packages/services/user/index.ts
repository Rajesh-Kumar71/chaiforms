import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { db } from "@repo/database";
import { usersTable } from "@repo/database/schema";
import { eq } from "drizzle-orm";

const JWT_SECRET = process.env.JWT_SECRET ?? "chaiforms-jwt-secret-change-this-in-production";
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET ?? "chaiforms-refresh-secret-change-this-in-production";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    fullName: string;
  };
}

class UserService {
  async register(
    email: string,
    password: string,
    fullName: string
  ): Promise<AuthTokens> {
    const existing = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase()))
      .limit(1);

    if (existing.length > 0) {
      throw new Error("Email is already registered");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const [user] = await db
      .insert(usersTable)
      .values({
        email: email.toLowerCase(),
        passwordHash,
        fullName,
        emailVerified: true,
      })
      .returning({
        id: usersTable.id,
        email: usersTable.email,
        fullName: usersTable.fullName,
      });

    if (!user) {
      throw new Error("Something went wrong creating your account");
    }

    return this.generateTokens(user);
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const [user] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email.toLowerCase()))
      .limit(1);

    if (!user || !user.passwordHash) {
      throw new Error("Invalid email or password");
    }

    const passwordMatches = await bcrypt.compare(password, user.passwordHash);

    if (!passwordMatches) {
      throw new Error("Invalid email or password");
    }

    return this.generateTokens({
      id: user.id,
      email: user.email,
      fullName: user.fullName,
    });
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokens> {
    let payload: { userId: string };

    try {
      payload = jwt.verify(refreshToken, JWT_REFRESH_SECRET) as { userId: string };
    } catch {
      throw new Error("Refresh token is invalid or expired");
    }

    const [user] = await db
      .select({
        id: usersTable.id,
        email: usersTable.email,
        fullName: usersTable.fullName,
      })
      .from(usersTable)
      .where(eq(usersTable.id, payload.userId))
      .limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    return this.generateTokens(user);
  }

  private generateTokens(user: {
    id: string;
    email: string;
    fullName: string;
  }): AuthTokens {
    const accessToken = jwt.sign(
      { userId: user.id, email: user.email },
      JWT_SECRET,
      { expiresIn: "15m" }
    );

    const refreshToken = jwt.sign(
      { userId: user.id },
      JWT_REFRESH_SECRET,
      { expiresIn: "30d" }
    );

    return { accessToken, refreshToken, user };
  }
}

export default UserService;