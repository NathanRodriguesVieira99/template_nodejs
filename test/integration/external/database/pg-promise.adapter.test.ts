import { PostgreSqlContainer, StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import { PGPromiseAdapter } from "@/external/database/pg-promise.adapter.ts";
import type { DatabaseConnection } from "@/application/ports/database/database-connection.ts";

let container: StartedPostgreSqlContainer;
let sut: DatabaseConnection;

beforeAll(async () => {
  container = await new PostgreSqlContainer("postgres:18-alpine").start();
  const url = container.getConnectionUri();
  sut = new PGPromiseAdapter(String(url));
});

afterAll(async () => {
  await sut.close();
  await container.stop();
});

describe("PGPromiseAdapter", () => {
  it("should make a query on database and return data", async () => {
    const [row] = await sut.query(`SELECT 1 as result`, []);
    expect(row.result).toBe(1);
  });
  it("should work with params on SQL", async () => {
    const param = 3;
    const [row] = await sut.query(`SELECT ? as result`, [param]);
    expect(row.result).toBe(param);
  });
});
