import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import api from "@/lib/axios";
import {
  createRoom,
  createUser,
  updateHotelImage,
  updateRoom,
  updateRoomImage,
  updateUser,
} from "./adminApi";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("admin API request contracts", () => {
  it("preserves creation keys, false values and nullable supervisor", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: { data: {} } });
    await createUser({
      name: "Test employee",
      email: "employee@example.test",
      role: "receptionist",
      active: false,
      supervisorId: null,
    });
    expect(post).toHaveBeenCalledWith("/admin/users", {
      name: "Test employee",
      email: "employee@example.test",
      role: "receptionist",
      phoneNumber: undefined,
      active: false,
      supervisor_id: null,
    });
    expect(post.mock.calls[0][1]).not.toHaveProperty("password");
  });

  it("omits empty password and undefined update fields", async () => {
    const put = vi.spyOn(api, "put").mockResolvedValue({ data: { data: {} } });
    await updateUser(7, { password: "", active: false, supervisorId: null });
    expect(put).toHaveBeenCalledWith("/admin/users/7", {
      active: false,
      supervisor_id: null,
    });
  });

  it("keeps room creation capacity and omits availability", async () => {
    const post = vi.spyOn(api, "post").mockResolvedValue({ data: {} });
    await createRoom({
      type: "Deluxe",
      price: 1200,
      capacity: 3,
      isAvailable: false,
      description: "",
    });
    expect(post).toHaveBeenCalledWith("/admin/rooms", {
      type: "Deluxe",
      price: 1200,
      capacity: 3,
      description: null,
    });
  });

  it("preserves explicit false availability and empty description clearing", async () => {
    const put = vi.spyOn(api, "put").mockResolvedValue({ data: {} });
    await updateRoom(8, { isAvailable: false, description: "" });
    expect(put).toHaveBeenCalledWith("/admin/rooms/8", {
      isAvailable: false,
      description: null,
    });
  });

  it("preserves image metadata wire names and nullable values", async () => {
    const put = vi.spyOn(api, "put").mockResolvedValue({ data: {} });
    const update = { altText: null, displayOrder: 0, isActive: false };
    const payload = { alt_text: null, display_order: 0, is_active: false };
    await updateHotelImage(9, update);
    await updateRoomImage(10, update);
    expect(put).toHaveBeenNthCalledWith(1, "/admin/hotel-images/9", payload);
    expect(put).toHaveBeenNthCalledWith(2, "/admin/room-images/10", payload);
  });
});
