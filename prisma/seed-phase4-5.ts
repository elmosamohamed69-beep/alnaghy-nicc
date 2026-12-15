import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const project = await prisma.project.findFirst({ orderBy: { createdAt: "asc" } });
  if (!project) {
    console.log("No project found.");
    return;
  }
  const pid = project.id;

  // Daily Logs
  if ((await prisma.dailyLog.count({ where: { projectId: pid } })) === 0) {
    await prisma.dailyLog.createMany({
      data: [
        {
          projectId: pid,
          logDate: new Date(),
          weather: "مشمس وصافي",
          temperature: "27°C",
          workSummary:
            "استكمال حدادة أعمدة الدور الأرضي (محاور A–D)، بدء تجهيز قواعد غرفة الـ Chiller، ورفع تشوينات البلوك.",
          equipment: "ونش برجي ×1، خلاطة خرسانة ×2، هزازات خرسانة ×4",
          visitors: "د. سلمى الشافعي (الاستشاري) — جولة استلام حدادة",
          incidents: "لا توجد حوادث سلامة",
          laborNotes: "المقاول العام: 42 عامل | التكييف: 12 فني | الكهرباء: 15 فني",
          totalWorkers: 69,
          status: "OPEN",
        },
        {
          projectId: pid,
          logDate: new Date(Date.now() - 86400000),
          weather: "غائم جزئيًا",
          temperature: "24°C",
          workSummary:
            "صب نظافة خرسانة عادية بجزء البدروم الشرقي، وتمديد مواسير التأسيس الكهربائية للدور الأول.",
          equipment: "مضخة خرسانة ×1، ونش برجي ×1",
          visitors: "أ. خالد المنصوري (ممثل المالك)",
          incidents: "لا توجد حوادث",
          laborNotes: "المقاول العام: 38 عامل | الكهرباء: 18 فني | العزل: 8 فنيين",
          totalWorkers: 64,
          status: "SIGNED_CLOSED",
          signedByName: "م. طارق محمود",
          signedAt: new Date(Date.now() - 72000000),
        },
      ],
    });
  }

  // Inspections
  if ((await prisma.inspection.count({ where: { projectId: pid } })) === 0) {
    const ins1 = await prisma.inspection.create({
      data: {
        projectId: pid,
        number: "INS-014",
        title: "فحص ما قبل صب الخرسانة — أعمدة الدور الأرضي",
        location: "الدور الأرضي — محاور A إلى E",
        category: "خرسانات",
        status: "IN_PROGRESS",
        inspectorName: "د. سلمى الشافعي",
      },
    });
    await prisma.inspectionItem.createMany({
      data: [
        {
          inspectionId: ins1.id,
          label: "مطابقة أقطار وأعداد حديد التسليح مع لوحة S-204",
          result: "PASS",
          note: "تمت المطابقة بالكامل",
        },
        {
          inspectionId: ins1.id,
          label: "التحقق من البسكوت الخرساني والغطاء (Cover)",
          result: "PASS",
        },
        {
          inspectionId: ins1.id,
          label: "اعتماد أبعاد العمود C4 بعد الرد على RFI-045",
          result: "FAIL",
          note: "بانتظار الإغلاق النهائي للوحات المعمارية المحدثة",
        },
        {
          inspectionId: ins1.id,
          label: "نظافة قاع الشدة الخشبية ورشها بالمياه قبل الصب",
          result: "PENDING",
        },
      ],
    });
  }

  // Punch List
  if ((await prisma.punchItem.count({ where: { projectId: pid } })) === 0) {
    await prisma.punchItem.createMany({
      data: [
        {
          projectId: pid,
          number: "PUNCH-012",
          title: "شرخ شعري في الحائط بجوار المدخل الشرقي",
          location: "الدور الأرضي — شقة / جناح 5",
          assignedTo: "شركة الناغي للمقاولات العامة",
          dueDate: new Date(Date.now() + 5 * 86400000),
          status: "OPEN",
          priority: "HIGH",
        },
        {
          projectId: pid,
          number: "PUNCH-013",
          title: "ضبط عزل مواسير التغذية المبردة قبل التغطية",
          location: "غرفة الـ Chiller — البدروم الأول",
          assignedTo: "الحديثة للتكييف والتبريد",
          dueDate: new Date(Date.now() + 7 * 86400000),
          status: "IN_PROGRESS",
          priority: "NORMAL",
        },
        {
          projectId: pid,
          number: "PUNCH-014",
          title: "تثبيت غطاء لوحة التوزيع DB-1 وترقيم القواطع",
          location: "الدور الأول — ممر الخدمات",
          assignedTo: "النور للأنظمة الكهربائية",
          dueDate: new Date(Date.now() - 2 * 86400000),
          status: "CLOSED",
          priority: "NORMAL",
          repairPhotoRef: "PHOTO-DB1-FIXED.jpg",
          closedAt: new Date(Date.now() - 86400000),
        },
      ],
    });
  }

  // Photos
  if ((await prisma.photo.count({ where: { projectId: pid } })) === 0) {
    await prisma.photo.createMany({
      data: [
        {
          projectId: pid,
          album: "الأعمال الإنشائية",
          title: "تجهيز حدادة العمود C4 بعد مراجعة اللوحة",
          location: "الدور الأرضي — محور C/2",
          drawingRef: "S-204",
          accentColor: "#e11d48",
        },
        {
          projectId: pid,
          album: "التكييف والميكانيكا",
          title: "قواعد التثبيت الخرسانية لوحدة Chiller",
          location: "البدروم الأول",
          drawingRef: "M-301",
          accentColor: "#0d9488",
        },
        {
          projectId: pid,
          album: "الواجهات والمعماري",
          title: "معاينة عرض المدخل الرئيسي الجديد",
          location: "الواجهة المطلة على النيل",
          drawingRef: "A-101",
          accentColor: "#4f46e5",
        },
        {
          projectId: pid,
          album: "الكهرباء",
          title: "تركيب مسارات الكابلات الرئيسية Cable Trays",
          location: "الدور الأول",
          drawingRef: "E-102",
          accentColor: "#d97706",
        },
      ],
    });
  }

  // Meetings
  if ((await prisma.meeting.count({ where: { projectId: pid } })) === 0) {
    const m1 = await prisma.meeting.create({
      data: {
        projectId: pid,
        number: "MTG-008",
        title: "اجتماع التنسيق الأسبوعي مع الاستشاري ومقاولي الباطن",
        date: new Date(Date.now() - 2 * 86400000),
        location: "غرفة اجتماعات الموقع — الكرفان الرئيسي",
        attendees: "م. طارق محمود، د. سلمى الشافعي، م. يوسف عادل، م. عمر فتحي",
        minutes:
          "تمت مراجعة تقدم الأعمال الإنشائية، التأكيد على سرعة إغلاق RFI-045، ومتابعة جدول توريد وحدة الـ Chiller.",
      },
    });
    await prisma.meetingActionItem.createMany({
      data: [
        {
          meetingId: m1.id,
          task: "إصدار اللوحة المعمارية المحدثة للعمود C4",
          owner: "د. سلمى الشافعي",
          dueDate: new Date(Date.now() + 2 * 86400000),
          done: false,
        },
        {
          meetingId: m1.id,
          task: "تقديم Submittal بديل لبورسلين البهو (R10)",
          owner: "م. كريم حسن",
          dueDate: new Date(Date.now() + 4 * 86400000),
          done: false,
        },
        {
          meetingId: m1.id,
          task: "تسليم خطة تركيب مسارات الكابلات الرئيسية",
          owner: "م. عمر فتحي",
          dueDate: new Date(Date.now() - 86400000),
          done: true,
        },
      ],
    });
  }

  // Transmittals
  if ((await prisma.transmittal.count({ where: { projectId: pid } })) === 0) {
    await prisma.transmittal.createMany({
      data: [
        {
          projectId: pid,
          number: "TRN-021",
          subject: "إرسال حزمة المخططات التنفيذية المحدثة (A-101 Rev 1)",
          fromCompany: "مكتب دار الاستشارات الهندسية",
          toCompany: "شركة الناغي للمقاولات العامة",
          contents: "ملف PDF موقع ومختوم من الاستشاري — نسخة للتنفيذ.",
          status: "RECEIVED",
        },
        {
          projectId: pid,
          number: "TRN-022",
          subject: "إرسال كتالوج وحدة Chiller المركزي للاعتماد",
          fromCompany: "شركة الناغي للمقاولات العامة",
          toCompany: "مكتب دار الاستشارات الهندسية",
          contents: "Submittal SUB-001 (قسم 23 64 00) مع شهادات الأداء.",
          status: "SENT",
        },
      ],
    });
  }

  // Specifications
  if ((await prisma.specSection.count({ where: { projectId: pid } })) === 0) {
    await prisma.specSection.createMany({
      data: [
        {
          projectId: pid,
          code: "03 30 00",
          division: "Division 03 — الخرسانة",
          title: "الخرسانة المصبوبة في الموقع (Cast-in-Place Concrete)",
          summary: "متطلبات المقاومة المميزة، الإضافات، المعالجة، واختبارات المكعبات.",
        },
        {
          projectId: pid,
          code: "09 30 00",
          division: "Division 09 — التشطيبات",
          title: "أعمال البورسلين والسيراميك (Tiling)",
          summary: "معامل مقاومة الانزلاق (R10 للبهو)، المواد اللاصقة، وفواصل التمدد.",
        },
        {
          projectId: pid,
          code: "23 64 00",
          division: "Division 23 — التكييف HVAC",
          title: "مبردات المياه المركزية (Packaged Water Chillers)",
          summary: "السعة التبريدية 400 طن، كفاءة الطاقة، ومستوى الضوضاء المسموح.",
        },
        {
          projectId: pid,
          code: "26 05 00",
          division: "Division 26 — الكهرباء",
          title: "الكابلات ومسارات القدرة الرئيسية",
          summary: "مقاسات الكابلات النحاسية، حوامل الكابلات، ومتطلبات التأريض.",
        },
      ],
    });
  }

  // Schedule
  if ((await prisma.scheduleTask.count({ where: { projectId: pid } })) === 0) {
    await prisma.scheduleTask.createMany({
      data: [
        {
          projectId: pid,
          wbs: "1.1",
          name: "أعمال الحفر والأساسات والبدرومين",
          phase: "الهيكل الإنشائي",
          startDate: new Date("2026-01-15"),
          endDate: new Date("2026-05-30"),
          plannedPct: 100,
          actualPct: 100,
          isCritical: true,
        },
        {
          projectId: pid,
          wbs: "1.2",
          name: "الهيكل الخرساني للأدوار الأرضي والمتكرر",
          phase: "الهيكل الإنشائي",
          startDate: new Date("2026-05-15"),
          endDate: new Date("2027-02-28"),
          plannedPct: 48,
          actualPct: 42,
          isCritical: true,
        },
        {
          projectId: pid,
          wbs: "2.1",
          name: "توريد وتركيب نظام التكييف المركزي (Chiller)",
          phase: "الكهروميكانيكا MEP",
          startDate: new Date("2026-09-01"),
          endDate: new Date("2027-06-30"),
          plannedPct: 20,
          actualPct: 15,
          isCritical: true,
        },
        {
          projectId: pid,
          wbs: "2.2",
          name: "شبكات الكهرباء والتيار الخفيف",
          phase: "الكهروميكانيكا MEP",
          startDate: new Date("2026-08-15"),
          endDate: new Date("2027-08-15"),
          plannedPct: 30,
          actualPct: 30,
          isCritical: false,
        },
        {
          projectId: pid,
          wbs: "3.1",
          name: "التشطيبات المعمارية والواجهات الزجاجية",
          phase: "التشطيبات",
          startDate: new Date("2027-01-10"),
          endDate: new Date("2027-11-30"),
          plannedPct: 10,
          actualPct: 8,
          isCritical: false,
        },
      ],
    });
  }

  // Budget Lines
  if ((await prisma.budgetLine.count({ where: { projectId: pid } })) === 0) {
    await prisma.budgetLine.createMany({
      data: [
        {
          projectId: pid,
          costCode: "03-100",
          description: "أعمال الخرسانات المسلحة والهيكل الإنشائي",
          originalBudget: 45_000_000,
          approvedCos: 0,
          committedCost: 38_500_000,
          actualCost: 19_200_000,
        },
        {
          projectId: pid,
          costCode: "09-300",
          description: "التشطيبات المعمارية وأرضيات البورسلين",
          originalBudget: 28_000_000,
          approvedCos: 0,
          committedCost: 14_000_000,
          actualCost: 2_800_000,
        },
        {
          projectId: pid,
          costCode: "23-640",
          description: "أعمال التكييف المركزي ووحدة الـ Chiller",
          originalBudget: 18_500_000,
          approvedCos: 0,
          committedCost: 17_200_000,
          actualCost: 3_100_000,
        },
        {
          projectId: pid,
          costCode: "26-050",
          description: "الأنظمة الكهربائية والكابلات واللوحات",
          originalBudget: 15_000_000,
          approvedCos: 0,
          committedCost: 13_400_000,
          actualCost: 4_500_000,
        },
      ],
    });
  }

  // Prime Contract Lines (SOV)
  if ((await prisma.primeContractLine.count({ where: { projectId: pid } })) === 0) {
    await prisma.primeContractLine.createMany({
      data: [
        {
          projectId: pid,
          itemCode: "SOV-01",
          description: "أعمال الأساسات والهيكل الخرساني للبرج",
          unit: "م3",
          quantity: 12000,
          unitPrice: 4500,
          approvedCos: 0,
          billedPct: 45,
        },
        {
          projectId: pid,
          itemCode: "SOV-02",
          description: "التشطيبات المعمارية الداخلية والواجهات",
          unit: "م2",
          quantity: 18000,
          unitPrice: 2000,
          approvedCos: 0,
          billedPct: 12,
        },
        {
          projectId: pid,
          itemCode: "SOV-03",
          description: "الأعمال الكهروميكانيكية المتكاملة (MEP)",
          unit: "مقطوعية",
          quantity: 1,
          unitPrice: 40_000_000,
          approvedCos: 0,
          billedPct: 20,
        },
      ],
    });
  }

  // Commitments
  if ((await prisma.commitment.count({ where: { projectId: pid } })) === 0) {
    await prisma.commitment.createMany({
      data: [
        {
          projectId: pid,
          number: "SC-001",
          vendorName: "الحديثة للتكييف والتبريد",
          specialty: "تكييف مركزي HVAC",
          costCode: "23-640",
          originalValue: 17_200_000,
          approvedCos: 0,
          retainagePct: 10,
          status: "ACTIVE",
        },
        {
          projectId: pid,
          number: "SC-002",
          vendorName: "النور للأنظمة الكهربائية",
          specialty: "كهرباء وتيار خفيف",
          costCode: "26-050",
          originalValue: 13_400_000,
          approvedCos: 0,
          retainagePct: 10,
          status: "ACTIVE",
        },
        {
          projectId: pid,
          number: "PO-014",
          vendorName: "المصرية للخرسانة الجاهزة",
          specialty: "توريد خرسانة جاهزة",
          costCode: "03-100",
          originalValue: 19_500_000,
          approvedCos: 0,
          retainagePct: 5,
          status: "ACTIVE",
        },
      ],
    });
  }

  // Change Events
  if ((await prisma.changeEvent.count({ where: { projectId: pid } })) === 0) {
    await prisma.changeEvent.createMany({
      data: [
        {
          projectId: pid,
          number: "CE-001",
          title: "تعديل قطاع وتسليح العمود C4 من 30×70 إلى 40×80",
          source: "RFI",
          sourceRef: "RFI-045",
          costCode: "03-100",
          estimatedCost: 420_000,
          status: "COR",
        },
        {
          projectId: pid,
          number: "CE-002",
          title: "ترقية بورسلين البهو الرئيسي إلى فئة مقاومة انزلاق R10",
          source: "OWNER_REQUEST",
          sourceRef: "OWN-012",
          costCode: "09-300",
          estimatedCost: 650_000,
          status: "EVENT",
        },
      ],
    });
  }

  // Pay Applications
  if ((await prisma.payApplication.count({ where: { projectId: pid } })) === 0) {
    await prisma.payApplication.createMany({
      data: [
        {
          projectId: pid,
          number: "PA-003",
          vendorName: "الحديثة للتكييف والتبريد",
          periodLabel: "مارس 2026",
          workCompleted: 4_800_000,
          retainagePct: 10,
          previouslyPaid: 2_600_000,
          status: "SUBMITTED",
        },
        {
          projectId: pid,
          number: "PA-004",
          vendorName: "النور للأنظمة الكهربائية",
          periodLabel: "مارس 2026",
          workCompleted: 5_200_000,
          retainagePct: 10,
          previouslyPaid: 3_150_000,
          status: "APPROVED",
        },
      ],
    });
  }

  console.log("Seeded Phases 4 & 5 successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
