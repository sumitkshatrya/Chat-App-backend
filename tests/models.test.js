import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { test } from "node:test";
import mongoose from "mongoose";
import User from "../src/models/user.model.js";
import Message from "../src/models/message.model.js";

test("all model modules register with Mongoose", async () => {
  const modelFiles = await readdir(new URL("../src/models/", import.meta.url));
  for (const file of modelFiles.filter((name) => name.endsWith(".js"))) {
    await import(new URL("../src/models/" + file, import.meta.url));
  }
  assert.ok(mongoose.models.User);
  assert.ok(mongoose.models.Message);
});

test("user schema preserves email normalization and required validation", async () => {
  const user = new User({ email: "  TEST@example.com ", fullName: "Test User", password: "password123" });
  await user.validate();
  assert.equal(user.email, "test@example.com");
  await assert.rejects(new User({ email: "test@example.com" }).validate(), (error) => error instanceof mongoose.Error.ValidationError);
});

test("message schema preserves sender ObjectId and default flags", async () => {
  const senderId = new mongoose.Types.ObjectId();
  const message = new Message({ senderId, text: "Test" });
  await message.validate();
  assert.equal(message.senderId.toString(), senderId.toString());
  assert.equal(message.isDeleted, false);
  await assert.rejects(new Message({ text: "No sender" }).validate(), (error) => error instanceof mongoose.Error.ValidationError);
});
