const { registerSchema, loginSchema, createJobSchema } = require("../../src/validators/schemas");

describe("Validation Schemas", () => {
  describe("registerSchema", () => {
    it("should pass with valid data", () => {
      const result = registerSchema.safeParse({
        body: { name: "John Doe", email: "john@example.com", password: "Password1", role: "jobseeker" },
      });
      expect(result.success).toBe(true);
    });

    it("should fail with short name", () => {
      const result = registerSchema.safeParse({
        body: { name: "J", email: "john@example.com", password: "Password1" },
      });
      expect(result.success).toBe(false);
    });

    it("should fail with password missing uppercase", () => {
      const result = registerSchema.safeParse({
        body: { name: "John", email: "john@example.com", password: "password1" },
      });
      expect(result.success).toBe(false);
    });

    it("should fail with password missing number", () => {
      const result = registerSchema.safeParse({
        body: { name: "John", email: "john@example.com", password: "PasswordOnly" },
      });
      expect(result.success).toBe(false);
    });
  });

  describe("loginSchema", () => {
    it("should pass with email and password", () => {
      const result = loginSchema.safeParse({ body: { email: "john@example.com", password: "anything" } });
      expect(result.success).toBe(true);
    });

    it("should fail with invalid email", () => {
      const result = loginSchema.safeParse({ body: { email: "not-email", password: "anything" } });
      expect(result.success).toBe(false);
    });
  });

  describe("createJobSchema", () => {
    it("should pass with all required fields", () => {
      const result = createJobSchema.safeParse({
        body: {
          title: "Senior Engineer",
          description: "A".repeat(60),
          companyId: "507f1f77bcf86cd799439011",
          type: "full-time",
          workMode: "remote",
          experienceLevel: "senior",
          category: "Engineering",
        },
      });
      expect(result.success).toBe(true);
    });

    it("should fail with short description", () => {
      const result = createJobSchema.safeParse({
        body: {
          title: "Senior Engineer",
          description: "Too short",
          companyId: "507f1f77bcf86cd799439011",
          type: "full-time",
          workMode: "remote",
          experienceLevel: "senior",
          category: "Engineering",
        },
      });
      expect(result.success).toBe(false);
    });
  });
});
