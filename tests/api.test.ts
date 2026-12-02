import request from "supertest";
import app from "../src/app";

describe("shop-api intregation tests", () => {
  it("get /health -> should return status 200 and ok message", async () => {
    const res = await request(app).get("/health");
    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({ status: "ok" });
  });

  it("GET /unknown-route -> should return 404 Not Found", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");
    expect(res.statusCode).toBe(404);
    expect(res.body.status).toBe(false);
    expect(res.body.message).toBe("Not Found");
  });

  it("POST /auth/login/send-otp -> should fail with 400 Zod validation for invalid phone", async () => {
    const res = await request(app)
      .post("/auth/login/send-otp")
      .send({ phone: "12345" });

    expect(res.statusCode).toBe(400);
    expect(res.body.status).toBe(false);
    expect(res.body.message).toBe("Validation failed");
    expect(res.body.errors[0].field).toBe("phone");
  });

  it("GET /auth/me -> should reject unauthenticated request with 401", async () => {
    const res = await request(app).get("/auth/me");
    expect(res.statusCode).toBe(401);
  });
});
