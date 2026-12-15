import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({ where: { passwordHash: null } });
  const defaultHash = hashPassword("123456");

  for (const u of users) {
    await prisma.user.update({
      where: { id: u.id },
      data: { passwordHash: defaultHash },
    });
  }

  console.log(`Updated passwordHash for ${users.length} users (default: 123456).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
