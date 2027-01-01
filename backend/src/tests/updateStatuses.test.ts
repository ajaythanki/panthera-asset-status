import { beforeEach, expect, test, vi } from "vitest";
import { getRules } from "../utils/getRules.js";
import { refreshStatuses } from "../utils/refreshStatuses.js";
import { updateStatuses } from "../utils/updateStatuses.js";
import { initialRules } from "./test_helper.js";

vi.mock("../utils/getRules.js");
vi.mock("../utils/refreshStatuses.js");

beforeEach(() => {
  vi.resetAllMocks();
});

// Old check can be slow, so it should not save over the result of the new rules
test("next check waits for the last one and gets the newest rules", async () => {
  const oldRules = [initialRules[0]];
  const newRules = [initialRules[1]];
  let finishFirst = (count: number) => {};

  vi.mocked(getRules).mockResolvedValueOnce(oldRules);
  vi.mocked(refreshStatuses).mockReturnValueOnce(
    new Promise((resolve) => {
      finishFirst = resolve;
    })
  );
  const first = updateStatuses();
  const second = updateStatuses();
  await vi.waitFor(() => expect(refreshStatuses).toHaveBeenCalledTimes(1));
  expect(getRules).toHaveBeenCalledTimes(1);

  vi.mocked(getRules).mockResolvedValueOnce(newRules);
  vi.mocked(refreshStatuses).mockResolvedValueOnce(0);
  finishFirst(1);
  await Promise.all([first, second]);

  expect(vi.mocked(refreshStatuses).mock.calls.map(([rules]) => rules)).toEqual([
    oldRules,
    newRules,
  ]);
});

test("next check still runs if the last one fails", async () => {
  vi.mocked(getRules).mockRejectedValueOnce(new Error("db"));
  await updateStatuses();

  vi.mocked(getRules).mockResolvedValueOnce(initialRules);
  await updateStatuses();
  expect(refreshStatuses).toHaveBeenCalledTimes(1);
});
