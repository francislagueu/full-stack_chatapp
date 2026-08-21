import { signup, login, logout, updateProfile, checkAuth } from "../auth.controller.js";
import User from "../../models/user.model.js";
import bcrypt from "bcryptjs";
import cloudinary from "../../lib/cloudinary.js";
import { generateToken } from "../../lib/utils.js";

jest.mock("../../models/user.model.js");
jest.mock("bcryptjs");
jest.mock("../../lib/cloudinary.js");
jest.mock("../../lib/utils.js");

describe("Auth Controller", () => {
  let req, res;

  beforeEach(() => {
    req = {
      body: {},
      user: { _id: "userId123" },
    };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
      cookie: jest.fn().mockReturnThis(),
    };
    jest.clearAllMocks();
  });

  describe("signup", () => {
    it("should return 400 if fields are missing", async () => {
      req.body = { email: "test@test.com" };
      await signup(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "All fields are required" });
    });

    it("should return 400 if password is too short", async () => {
      req.body = { fullName: "Test User", email: "test@test.com", password: "123" };
      await signup(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "Password must be at least 6 characters" });
    });

    it("should return 400 if user already exists", async () => {
      req.body = { fullName: "Test User", email: "test@test.com", password: "password123" };
      User.findOne.mockResolvedValue({ email: "test@test.com" });
      await signup(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "Email already exists" });
    });

    it("should create a new user and return 201 on success", async () => {
      const userData = { fullName: "Test User", email: "test@test.com", password: "password123", username: "testuser", bio: "bio" };
      req.body = userData;
      User.findOne.mockResolvedValue(null);
      bcrypt.genSalt.mockResolvedValue("salt");
      bcrypt.hash.mockResolvedValue("hashedPassword");
      
      const saveMock = jest.fn().mockResolvedValue(true);
      User.mockImplementation(() => ({
        ...userData,
        _id: "newUserId",
        password: "hashedPassword",
        save: saveMock,
      }));

      await signup(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(generateToken).toHaveBeenCalledWith("newUserId", res);
      expect(saveMock).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
        _id: "newUserId",
        email: "test@test.com",
      }));
    });
  });

  describe("login", () => {
    it("should return 400 if user not found", async () => {
      req.body = { email: "test@test.com", password: "password123" };
      User.findOne.mockResolvedValue(null);
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "Invalid credentials" });
    });

    it("should return 400 if password incorrect", async () => {
      req.body = { email: "test@test.com", password: "password123" };
      User.findOne.mockResolvedValue({ _id: "userId", password: "hashedPassword" });
      bcrypt.compare.mockResolvedValue(false);
      await login(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "Invalid credentials" });
    });

    it("should return 200 and user data on successful login", async () => {
      const user = { _id: "userId", fullName: "Test User", email: "test@test.com", password: "hashedPassword", profilePic: "" };
      req.body = { email: "test@test.com", password: "password123" };
      User.findOne.mockResolvedValue(user);
      bcrypt.compare.mockResolvedValue(true);

      await login(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(generateToken).toHaveBeenCalledWith(user._id, res);
      expect(res.json).toHaveBeenCalledWith({
        _id: user._id,
        fullName: user.fullName,
        email: user.email,
        profilePic: user.profilePic,
      });
    });
  });

  describe("logout", () => {
    it("should clear cookie and return 200", () => {
      logout(req, res);
      expect(res.cookie).toHaveBeenCalledWith("jwt", "", { maxAge: 0 });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ message: "Logged out successfully" });
    });
  });

  describe("updateProfile", () => {
    it("should return 400 if profilePic is missing", async () => {
      req.body = { username: "newname" };
      await updateProfile(req, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: "Profile pic is required" });
    });

    it("should update user profile and return 200", async () => {
      req.body = { profilePic: "base64data", username: "newname", bio: "newbio" };
      cloudinary.uploader.upload.mockResolvedValue({ secure_url: "http://cloudinary.com/pic.jpg" });
      const updatedUser = { _id: "userId123", profilePic: "http://cloudinary.com/pic.jpg", username: "newname", bio: "newbio" };
      User.findByIdAndUpdate.mockResolvedValue(updatedUser);

      await updateProfile(req, res);

      expect(cloudinary.uploader.upload).toHaveBeenCalledWith("base64data");
      expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
        "userId123",
        { profilePic: "http://cloudinary.com/pic.jpg", username: "newname", bio: "newbio" },
        { new: true }
      );
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(updatedUser);
    });
  });

  describe("checkAuth", () => {
    it("should return user data with 200", () => {
      checkAuth(req, res);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(req.user);
    });
  });
});
