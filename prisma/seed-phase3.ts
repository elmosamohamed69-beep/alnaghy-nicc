import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.findFirst({ orderBy: { createdAt: "asc" } });
  if (!project) {
    console.log("No project found. Run npm run db:seed first.");
    return;
  }

  const [siteEng, pm, consultant, hvacUser, elecUser, owner] = await Promise.all([
    prisma.user.findUnique({ where: { email: "karim.site@alnaghy-nicc.example" } }),
    prisma.user.findUnique({ where: { email: "tarek.pm@alnaghy-nicc.example" } }),
    prisma.user.findUnique({ where: { email: "salma@dar-eng.example" } }),
    prisma.user.findUnique({ where: { email: "youssef@modern-ac.example" } }),
    prisma.user.findUnique({ where: { email: "omar@alnour.example" } }),
    prisma.user.findUnique({ where: { email: "khaled@nile-group.example" } }),
  ]);

  const hvacCompany = await prisma.company.findFirst({
    where: { projectId: project.id, specialty: { contains: "تكييف" } },
  });
  const elecCompany = await prisma.company.findFirst({
    where: { projectId: project.id, specialty: { contains: "كهرباء" } },
  });
  const a101 = await prisma.drawing.findFirst({
    where: { projectId: project.id, number: "A-101" },
  });
  const m301 = await prisma.drawing.findFirst({
    where: { projectId: project.id, number: "M-301" },
  });

  // Seed RFIs if none exist
  const rfiCount = await prisma.rFI.count({ where: { projectId: project.id } });
  if (rfiCount === 0) {
    const rfi045 = await prisma.rFI.create({
      data: {
        projectId: project.id,
        number: "RFI-045",
        title: "تعارض أبعاد العمود C4 بين المعماري (30×70) والإنشائي (40×80)",
        question:
          "أثناء مراجعة لوحة الأعمدة الإنشائية S-204 مع المسقط المعماري A-101، تبين أن العمود C4 محدد بأبعاد 40×80 سم إنشائيًا بينما المعماري يظهره 30×70 سم. لا يمكن بدء النجارة أو الصب قبل اعتماد القطاع النهائي.",
        priority: "URGENT",
        status: "OPEN",
        dueDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days overdue!
        drawingId: a101?.id ?? null,
        markupRef: "CLOUD-C4",
        costImpact: true,
        scheduleImpact: true,
        createdById: siteEng?.id ?? null,
        ballInCourtId: consultant?.id ?? null,
      },
    });

    await prisma.rFIMessage.createMany({
      data: [
        {
          rfiId: rfi045.id,
          authorId: siteEng?.id ?? null,
          eventType: "NOTE",
          body: "تم إنشاء RFI-045 وإرفاق Cloud على اللوحة A-101 يوضح التعارض.",
          createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
        },
        {
          rfiId: rfi045.id,
          authorId: pm?.id ?? null,
          eventType: "SEND_OPEN",
          body: "تمت مراجعة مدير المشروع وإرسال الطلب رسميًا للاستشاري. الكرة في ملعب الاستشاري.",
          createdAt: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
        },
      ],
    });

    const rfi046 = await prisma.rFI.create({
      data: {
        projectId: project.id,
        number: "RFI-046",
        title: "تأكيد منسوب قواعد التثبيت بغرفة الـ Chiller",
        question:
          "برجاء تأكيد ارتفاع القواعد الخرسانية (Inertia Bases) في غرفة الـ Chiller بالدور الأرضي قبل تنفيذ شبكة الصرف.",
        priority: "HIGH",
        status: "INTERNAL_REVIEW",
        dueDate: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
        drawingId: m301?.id ?? null,
        createdById: hvacUser?.id ?? siteEng?.id ?? null,
        ballInCourtId: pm?.id ?? null,
      },
    });

    await prisma.rFIMessage.create({
      data: {
        rfiId: rfi046.id,
        authorId: hvacUser?.id ?? null,
        eventType: "SUBMIT_REVIEW",
        body: "تم رفع الاستفسار لمراجعة مدير المشروع قبل الإرسال للاستشاري.",
      },
    });

    const rfi047 = await prisma.rFI.create({
      data: {
        projectId: project.id,
        number: "RFI-047",
        title: "مواصفة عزل الرطوبة لحوائط البدروم الخارجية",
        question: "هل المطلوب تنفيذ طبقتين من الممبرين 4 مم أم طبقة واحدة مع لوح حماية؟",
        officialAnswer:
          "يُعتمد تنفيذ طبقتين من لفائف البيتومين 4 مم متقاطعتين مع ألواح حماية بوليسترين بكثافة 32 كجم/م3 طبقًا للمواصفات.",
        priority: "NORMAL",
        status: "ANSWERED",
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        answeredAt: new Date(),
        createdById: siteEng?.id ?? null,
        ballInCourtId: pm?.id ?? siteEng?.id ?? null,
      },
    });

    await prisma.rFIMessage.create({
      data: {
        rfiId: rfi047.id,
        authorId: consultant?.id ?? null,
        eventType: "RESPONSE",
        body: "تم إرسال الرد الرسمي من الاستشاري — بانتظار قراءة المقاول وإغلاق الطلب أو إعادة فتحه.",
      },
    });

    console.log("Seeded 3 RFIs.");
  }

  // Seed Submittals if none exist
  const subCount = await prisma.submittal.count({ where: { projectId: project.id } });
  if (subCount === 0) {
    const sub1 = await prisma.submittal.create({
      data: {
        projectId: project.id,
        number: "SUB-001",
        specSection: "23 64 00",
        title: "اعتماد وحدة Chiller مركزي سعة 400 طن تبريد",
        type: "PRODUCT_DATA",
        status: "SUBMITTED",
        currentRevisionNo: "Rev 1",
        subcontractorId: hvacCompany?.id ?? null,
        createdById: hvacUser?.id ?? null,
        ballInCourtId: consultant?.id ?? null,
        requiredOnSiteDate: new Date(Date.now() + 65 * 24 * 60 * 60 * 1000),
        reviewDays: 14,
        fabricationDays: 45,
      },
    });

    await prisma.submittalRevision.create({
      data: {
        submittalId: sub1.id,
        revisionNo: "Rev 1",
        revIndex: 1,
        fileName: "Chiller_400TR_Catalog_Rev1.pdf",
        notes: "كتالوج الشركة المصنعة ومنحنيات الأداء وشهادة الكفاءة.",
        outcome: "PENDING",
      },
    });

    await prisma.submittalWorkflowStep.createMany({
      data: [
        {
          submittalId: sub1.id,
          stepOrder: 1,
          roleLabel: "مراجعة داخلية (مدير المشروع)",
          reviewerId: pm?.id ?? null,
          status: "APPROVED",
          comment: "المستندات مكتملة — تمت الموافقة على الإرسال للاستشاري.",
          decidedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
        {
          submittalId: sub1.id,
          stepOrder: 2,
          roleLabel: "الاستشاري / مدير التصميم",
          reviewerId: consultant?.id ?? null,
          status: "PENDING",
        },
        {
          submittalId: sub1.id,
          stepOrder: 3,
          roleLabel: "اعتماد المالك النهائي",
          reviewerId: owner?.id ?? null,
          status: "PENDING",
        },
      ],
    });

    const sub2 = await prisma.submittal.create({
      data: {
        projectId: project.id,
        number: "SUB-002",
        specSection: "09 30 00",
        title: "عينة بورسلين أرضيات البهو الرئيسي 60×120",
        type: "SAMPLE",
        status: "REVISE_AND_RESUBMIT",
        currentRevisionNo: "Rev 1",
        createdById: siteEng?.id ?? null,
        ballInCourtId: siteEng?.id ?? null,
        requiredOnSiteDate: new Date(Date.now() + 40 * 24 * 60 * 60 * 1000),
        reviewDays: 10,
        fabricationDays: 20,
      },
    });

    await prisma.submittalRevision.create({
      data: {
        submittalId: sub2.id,
        revisionNo: "Rev 1",
        revIndex: 1,
        fileName: "Lobby_Porcelain_Sample_Rev1.pdf",
        notes: "العينة المقدمة ذات معامل احتكاك أقل من المطلوب بالبهو.",
        outcome: "REVISE_AND_RESUBMIT",
      },
    });

    await prisma.submittalWorkflowStep.create({
      data: {
        submittalId: sub2.id,
        stepOrder: 1,
        roleLabel: "الاستشاري المعماري",
        reviewerId: consultant?.id ?? null,
        status: "REVISE_AND_RESUBMIT",
        comment: "برجاء تقديم بديل مقاوم للانزلاق (R10) وإعادة التقديم كـ Rev 2.",
        decidedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      },
    });

    const sub3 = await prisma.submittal.create({
      data: {
        projectId: project.id,
        number: "SUB-003",
        specSection: "26 05 00",
        title: "رسومات تنفيذية لمسارات الكابلات الرئيسية",
        type: "SHOP_DRAWING",
        status: "CLOSED",
        currentRevisionNo: "Rev 1",
        subcontractorId: elecCompany?.id ?? null,
        createdById: elecUser?.id ?? null,
        ballInCourtId: null,
        requiredOnSiteDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        reviewDays: 14,
        fabricationDays: 30,
      },
    });

    await prisma.submittalRevision.create({
      data: {
        submittalId: sub3.id,
        revisionNo: "Rev 1",
        revIndex: 1,
        fileName: "Main_Cable_Trays_SD_Rev1.pdf",
        notes: "معتمد نهائيًا وتم توزيع النسخة على الموقع.",
        outcome: "APPROVED",
      },
    });

    await prisma.submittalWorkflowStep.create({
      data: {
        submittalId: sub3.id,
        stepOrder: 1,
        roleLabel: "الاستشاري الكهربائي",
        reviewerId: consultant?.id ?? null,
        status: "APPROVED",
        comment: "معتمد — مطابق للمواصفات.",
        decidedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
      },
    });

    console.log("Seeded 3 Submittals.");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
