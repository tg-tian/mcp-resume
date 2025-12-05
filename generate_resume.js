import fs from "fs";
import PDFDocument from "pdfkit";
import SVGtoPDF from "svg-to-pdfkit";
import path from "path";
import { fileURLToPath } from "url";

const COLORS = {
  text: "#333333",
  gray: "#777777",
  line: "#000000",
  blue: "#1a73e8"
};

const DATE_COL_WIDTH = 140;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FONT_PATH =  path.join(__dirname, "fonts", "NotoSerifCJKsc-Regular.otf");
const FONT_PATH_BOLD =  path.join(__dirname, "fonts", "NotoSerifCJKsc-Bold.otf");
let HAS_CJK_BOLD = false;
let FONT_NAME = "Helvetica";
let FONT_BOLD_NAME = "Helvetica-Bold";

function applyCJKFont(doc) {
  if (fs.existsSync(FONT_PATH)) {
    doc.registerFont("CJK", FONT_PATH);
    FONT_NAME = "CJK";
    doc.font(FONT_NAME);
  }
  if (fs.existsSync(FONT_PATH_BOLD)) {
    doc.registerFont("CJK-Bold", FONT_PATH_BOLD);
    FONT_BOLD_NAME = "CJK-Bold";
    HAS_CJK_BOLD = true;
  }
}

const ICON_SVGS = {
  location:
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#333333" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5S10.62 6.5 12 6.5s2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>',
  phone:
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#333333" d="M6.62 10.79a15.05 15.05 0 006.59 6.59l2.2-2.2a1 1 0 011.11-.21c1.2.49 2.53.76 3.89.76a1 1 0 011 1v3.5a1 1 0 01-1 1c-9.39 0-17-7.61-17-17a1 1 0 011-1H5a1 1 0 011 1c0 1.36.27 2.69.76 3.89a1 1 0 01-.21 1.11l-2.2 2.2z"/></svg>',
  email:
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#333333" d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2zm-1.4 3L12 12 5.4 7H20z"/></svg>',
  website:
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path fill="#333333" d="M12 2a10 10 0 100 20 10 10 0 000-20zm4.9 6h-2.4a14.7 14.7 0 00-1.6-3.2A8.02 8.02 0 0116.9 8zm-5.5-3.2A14.7 14.7 0 009 8H6.1A8.02 8.02 0 0111.4 4.8zM6 10h3a16.2 16.2 0 000 4H6a8.02 8.02 0 010-4zm5 0h2a13.7 13.7 0 010 4h-2a13.7 13.7 0 010-4zM6.1 16H9a14.7 14.7 0 001.8 3.2A8.02 8.02 0 016.1 16zM12.9 19.2A14.7 14.7 0 0014.5 16h2.4a8.02 8.02 0 01-4 3.2zM18 14h-3a16.2 16.2 0 000-4h3a8.02 8.02 0 010 4z"/></svg>'
};

function drawHeader(doc, data) {
  doc
    .fontSize(26)
    .fillColor(COLORS.text)
    .text(data.fullName, { align: "center" });
  doc.moveDown(0.1);
  const contactItems = [
    { key: "location", value: data.location },
    { key: "phone", value: data.phone },
    { key: "email", value: data.email },
    { key: "website", value: data.website }
  ].filter(i => i.value);

  doc.fontSize(10).fillColor(COLORS.text);
  drawContactIcons(doc, contactItems);
  doc.moveDown(0.6);
}

function sectionTitle(doc, title) {
  doc
    .fontSize(14)
    .fillColor(COLORS.text)
    .text(title.toUpperCase());
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  doc.strokeColor(COLORS.line).lineWidth(1).moveTo(left, doc.y).lineTo(right, doc.y).stroke();
  doc.moveDown(0.4);
}

function drawContactIcons(doc, items) {
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const width = right - left;
  let x = left;
  let y = doc.y;
  const iconSize = 10;
  const gap = 6;
  const itemGap = 18;
  const lineHeight = 14;
  const baselineAdjust = 3;
  const rows = [];
  let currentRow = [];
  let currentWidth = 0;

  items.forEach(({ key, value }) => {
    const textWidth = doc.widthOfString(value);
    const itemWidth = iconSize + gap + textWidth + itemGap;
    if (currentWidth + itemWidth > width && currentRow.length > 0) {
      rows.push({ items: currentRow, rowWidth: currentWidth - itemGap });
      currentRow = [];
      currentWidth = 0;
    }
    currentRow.push({ key, value, textWidth });
    currentWidth += itemWidth;
  });
  if (currentRow.length > 0) {
    rows.push({ items: currentRow, rowWidth: currentWidth - itemGap });
  }

  rows.forEach(({ items: rowItems, rowWidth }) => {
    x = left + Math.max(0, Math.floor((width - rowWidth) / 2));
    rowItems.forEach(({ key, value, textWidth }) => {
      const svg = ICON_SVGS[key];
      if (svg) {
        SVGtoPDF(doc, svg, x, y + baselineAdjust, { width: iconSize, height: iconSize });
      }
      const xText = x + iconSize + gap;
      if (key === "website") {
        const url = normalizeUrl(value);
        doc.fillColor(COLORS.blue);
        doc.text(value, xText, y, { lineBreak: false });
        if (url) doc.link(xText, y, textWidth, lineHeight, url);
        doc.fillColor(COLORS.text);
      } else if (key === "email") {
        const mail = "mailto:" + String(value);
        doc.text(value, xText, y, { lineBreak: false });
        doc.link(xText, y, textWidth, lineHeight, mail);
      } else {
        doc.text(value, xText, y, { lineBreak: false });
      }
      x += iconSize + gap + textWidth + itemGap;
    });
    y += lineHeight;
  });
  doc.x = left;
  doc.y = y;
}

function normalizeUrl(v) {
  const s = String(v || "").trim();
  if (!s) return s;
  if (/^https?:\/\//i.test(s)) return s;
  return "https://" + s;
}

function truncateToWidth(doc, text, maxWidth) {
  const s = String(text || "");
  if (!s) return s;
  if (doc.widthOfString(s) <= maxWidth) return s;
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const candidate = out + s[i] + "…";
    if (doc.widthOfString(candidate) > maxWidth) break;
    out += s[i];
  }
  return out + "…";
}


function drawEducation(doc, { education }) {
  if (!education || education.length === 0) return;
  sectionTitle(doc, "教育经历");
  education.forEach(item => {
    const title = `${item.institution} — ${item.degree}`;
    const dates = `${item.startDate} to ${item.endDate}`;
    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const avail = right - left;
    const gap = 10;
    const yRow = doc.y;
    const titleW = Math.max(0, avail - DATE_COL_WIDTH - gap);
    doc.fontSize(11).fillColor(COLORS.text).text(title, left, yRow, { width: titleW });
    doc.fontSize(10).fillColor(COLORS.gray).text(dates, left, yRow, { width: avail, align: "right" });
    doc.x = left;
    doc.y = Math.max(doc.y, yRow + 16);
    if (item.summary) doc.fillColor(COLORS.text).text(item.summary);
    doc.moveDown(0.1);
  });
  doc.moveDown(0.6);
}

function drawExperience(doc, { experience }) {
  if (!experience || experience.length === 0) return;
  sectionTitle(doc, "职业经历");
  experience.forEach(item => {
    const position = item.position || "";
    const department = item.department || item.dept || "";
    const company = item.company || "";
    const dates = `${item.startDate} to ${item.endDate}`;
    const left = doc.page.margins.left;
    const right = doc.page.width - doc.page.margins.right;
    const avail = right - left;
    const gap = 10;
    const yRow = doc.y;
    const headerW = Math.max(0, avail - DATE_COL_WIDTH - gap);
    let x = left;
    
    const boldName = HAS_CJK_BOLD ? FONT_BOLD_NAME : FONT_NAME;
    doc.fontSize(11).fillColor(COLORS.text).font(boldName);
    let posText = position;
    if (doc.widthOfString(posText) > headerW) posText = truncateToWidth(doc, posText, headerW);
    if (posText) {
      doc.text(posText, x, yRow, { lineBreak: false });
      x += doc.widthOfString(posText);
    }

    if (department) {
      const sep = posText ? " · " : "";
      doc.font(FONT_NAME).text(sep, x, yRow, { lineBreak: false });
      x += doc.widthOfString(sep);
      doc.font(boldName);
      const remainDept = headerW - (x - left);
      let deptText = department;
      if (remainDept <= 0) deptText = "";
      else if (doc.widthOfString(deptText) > remainDept) deptText = truncateToWidth(doc, deptText, remainDept);
      if (deptText) {
        doc.text(deptText, x, yRow, { lineBreak: false });
        x += doc.widthOfString(deptText);
      }
    }

    const sep2 = (posText || department) ? " — " : "";
    doc.font(FONT_NAME).text(sep2, x, yRow, { lineBreak: false });
    x += doc.widthOfString(sep2);

    doc.fillColor(COLORS.blue).font(FONT_NAME);
    const remainComp = headerW - (x - left);
    let compText = company;
    if (remainComp <= 0) compText = "";
    else if (doc.widthOfString(compText) > remainComp) compText = truncateToWidth(doc, compText, remainComp);
    if (compText) {
      doc.text(compText, x, yRow, { lineBreak: false });
      x += doc.widthOfString(compText);
    }

    doc.fillColor(COLORS.gray).font(FONT_NAME);
    doc.fontSize(10).text(dates, left, yRow, { width: avail, align: "right" });
    doc.x = left;
    doc.y = Math.max(doc.y, yRow + 16);
    if (item.highlights) {
      item.highlights.forEach(h => {
        doc.fontSize(10).fillColor(COLORS.text).text(`• ${h}`, { indent: 10 });
      });
    }
    doc.moveDown(0.3);
  });
  doc.moveDown(0.6);
}


function drawSkills(doc, { skills }) {
  if (!skills || !Array.isArray(skills) || skills.length === 0) return;
  sectionTitle(doc, "专业技能");

  const uniq = Array.from(new Set(skills.map(s => String(s || "").trim()).filter(Boolean)));

  uniq.forEach(s => {
    doc.font(FONT_NAME).fontSize(10).fillColor(COLORS.text).text(`• ${s}`, { indent: 10 });
  });
  doc.moveDown(0.6);
}

function drawHonors(doc, { honors }) {
  if (!honors || !Array.isArray(honors) || honors.length === 0) return;
  sectionTitle(doc, "荣誉奖项");
  honors
    .map(s => String(s || "").trim())
    .filter(Boolean)
    .forEach(s => {
      doc.font(FONT_NAME).fontSize(10).fillColor(COLORS.text).text(`• ${s}`, { indent: 10 });
    });
  doc.moveDown(0.6);
}

function drawProjects(doc, { projects }) {
  if (!projects || projects.length === 0) return;
  sectionTitle(doc, "项目经历");
  const left = doc.page.margins.left;
  const right = doc.page.width - doc.page.margins.right;
  const avail = right - left;
  const lineH = 16;

  projects.forEach(item => {
    const name = String(item.name || "");
    const url = item.url ? String(item.url) : "";
    const boldName = HAS_CJK_BOLD ? FONT_BOLD_NAME : FONT_NAME;

    doc.font(FONT_NAME).fontSize(10);
    let urlW = url ? doc.widthOfString(url) : 0;
    const maxUrlW = Math.floor(avail * 0.5);
    let urlDraw = url;
    if (url && urlW > maxUrlW) {
      urlDraw = truncateToWidth(doc, url, maxUrlW);
      urlW = doc.widthOfString(urlDraw);
    }

    const nameMax = Math.max(0, avail - (url ? (urlW + 10) : 0));
    doc.font(boldName).fontSize(11);
    let nameDraw = name;
    if (doc.widthOfString(nameDraw) > nameMax) {
      nameDraw = truncateToWidth(doc, nameDraw, nameMax);
    }

    const y = doc.y;
    doc.font(boldName).fontSize(11).fillColor(COLORS.text).text(nameDraw, left, y, { lineBreak: false });

    if (url) {
      doc.font(FONT_NAME).fontSize(10).fillColor(COLORS.blue)
        .text(urlDraw, left, y, { width: avail, align: "right", lineBreak: false });
      const xLink = left + (avail - urlW);
      doc.link(xLink, y, urlW, lineH, normalizeUrl(url));
      doc.fillColor(COLORS.text);
    }

    doc.x = left;
    doc.y = Math.max(doc.y, y + lineH);

    doc.font(FONT_NAME);
    if (item.summary)
      doc.fontSize(10).fillColor(COLORS.text).text(item.summary);

    if (item.highlights) {
      item.highlights.forEach(h => {
        doc.font(FONT_NAME).fontSize(10).fillColor(COLORS.text).text(`• ${h}`, { indent: 10 });
      });
    }

    doc.moveDown(0.7);
  });

  doc.moveDown(1);
}

function normalizeSectionKey(s) {
  return String(s || "").toLowerCase();
}

const SECTION_RENDERERS = {
  experience: drawExperience,
  education: drawEducation,
  projects: drawProjects,
  skills: drawSkills,
  honors: drawHonors
};

function exportResume(data, outputPath = "resume.pdf") {
  const doc = new PDFDocument({ margins: { top: 24, bottom: 40, left: 40, right: 40 } });
  doc.pipe(fs.createWriteStream(outputPath));
  applyCJKFont(doc);
  drawHeader(doc, data);

  // Section 排序
  const ordered = (data.order || []).map(normalizeSectionKey);
  const allSections = Object.keys(SECTION_RENDERERS);

  const seen = new Set();
  const finalOrder = [];

  ordered.forEach(section => {
    const key = normalizeSectionKey(section);
    if (SECTION_RENDERERS[key] && !seen.has(key)) {
      finalOrder.push(key);
      seen.add(key);
    }
  });

  allSections.forEach(section => {
    if (!seen.has(section)) {
      finalOrder.push(section);
      seen.add(section);
    }
  });

  finalOrder.forEach(section => {
    if (SECTION_RENDERERS[section]) {
      SECTION_RENDERERS[section](doc, data);
    }
  });
  doc.end();
}

const data = {
  "fullName": "李明",
  "email": "liming.backend@gmail.com",
  "phone": "+86 138-1234-5678",
  "location": "上海",
  "website": "https://github.com/liming-dev",
  "education": [
    {
      "institution": "上海交通大学",
      "degree": "计算机科学与工程（学士）",
      "startDate": "2016-09",
      "endDate": "2020-06",
      "summary": "GPA 3.6/4.0；主修：数据结构与算法、数据库系统、操作系统、计算机网络、分布式系统、软件工程；ACM 协会成员；完成基于 Redis 的分布式计数服务课程设计"
    }
  ],
  "experience": [
    {
      "company": "美团",
      "department": "到店平台",
      "position": "后端开发工程师",
      "startDate": "2020-07",
      "endDate": "2023-02",
      "highlights": [
        "负责商家服务后台核心模块，技术栈：Java、Spring Boot、MyBatis、MySQL、Redis、Kafka、Nginx",
        "设计并落地订单服务分库分表（ShardingSphere），读写分离，稳定支撑日均 8k QPS，峰值 15k QPS",
        "改造单体为微服务，拆分用户、订单、商家、结算域，服务间通信采用 gRPC/HTTP，部署在 Kubernetes",
        "引入链路追踪与指标采集（OpenTelemetry + Jaeger + Prometheus），故障定位时间缩短 60%",
        "优化 MySQL 索引与慢查询（覆盖索引、分页优化、合理使用联合索引），p95 查询时延下降 60%",
        "构建统一分布式锁组件（基于 Redis/Redisson），解决库存扣减并发安全与幂等问题",
        "搭建灰度发布与回滚流水线（GitLab CI/CD + Helm），上线失败率下降 40%",
        "参与高可用治理：限流熔断（Sentinel/Resilience4j）、降级策略、重试与超时控制"
      ]
    },
    {
      "company": "拼多多",
      "department": "供应链中台",
      "position": "高级后端开发工程师",
      "startDate": "2023-03",
      "endDate": "至今",
      "highlights": [
        "负责库存与履约系统，领域建模（限界上下文、聚合等），模块稳定性提升至 99.95%",
        "实现库存扣减最终一致方案：事务消息（Kafka）+ 幂等键 + 去重表，丢单率降至近似 0",
        "引入事件驱动架构（EDA），订单状态更新与库存变更解耦，吞吐提升 3 倍",
        "双机房容灾演练与压测（JMeter/Gatling），设计热备读库与写入隔离，关键路径 p99 降低 35%",
        "建立服务健康度与告警体系（Prometheus + Grafana + Alertmanager），MTTR 降低 50%",
        "推动云原生落地：Kubernetes + Helm + ArgoCD，发布效率提升 2 倍",
        "建设测试金字塔：单测（JUnit/Mockito/Testcontainers）、集成测试、压测与回归，覆盖率提升至 75%",
        "主导数据归档与冷热分离（MySQL + ClickHouse），长表查询性能提升 10 倍"
      ]
    }
  ],
  "projects": [
    {
      "name": "短链服务",
      "role": "独立开发",
      "url": "https://github.com/liming-dev/shortlink",
      "summary": "Go + Gin + Redis + MySQL 实现的短链接系统，支持自定义链接、过期策略、访问统计与防刷",
      "highlights": [
        "QPS 峰值 12k，采用滑动窗口限流与布隆过滤器抵御恶意请求",
        "使用 Snowflake 生成分布式 ID，链接哈希冲突率控制在 10^-6",
        "引入读写分离与热点 Key 本地缓存（LRU），命中率 95%+",
        "CI/CD（GitHub Actions），容器化部署（Docker + Kubernetes）"
      ]
    },
    {
      "name": "订单服务重构",
      "role": "负责人",
      "summary": "将单体订单服务拆分为独立微服务，构建可靠消息与幂等体系，提升扩展性与稳定性",
      "highlights": [
        "订单、支付、通知服务解耦，采用事件总线（Kafka）传播状态",
        "实现重试与死信队列，异常消息自动兜底",
        "对外 API 设计符合 RESTful 与幂等要求，提供 OpenAPI 文档",
        "服务级容错（限流、熔断、降级）落地并通过压测验证"
      ]
    },
    {
      "name": "库存系统压测平台",
      "role": "发起人",
      "summary": "为库存与履约系统搭建可复用压测平台，定位性能瓶颈并量化优化收益",
      "highlights": [
        "封装典型业务流量模型，支持场景回放与参数化",
        "识别数据库锁冲突与慢索引，指导拆库与索引重建",
        "引入容量评估与预案，支持高峰前扩容与降级策略"
      ]
    }
  ],
  "skills": [
    "Java",
    "Go",
    "Python",
    "Spring Boot",
    "Spring Cloud",
    "MyBatis",
    "gRPC",
    "RESTful API 设计",
    "MySQL",
    "Redis",
    "PostgreSQL",
    "Elasticsearch",
    "Kafka",
    "RabbitMQ",
    "Docker",
    "Kubernetes",
    "Helm",
    "ArgoCD",
    "Prometheus",
    "Grafana",
    "OpenTelemetry/Jaeger",
    "Linux",
    "Nginx",
    "GitLab CI/CD",
    "JMeter/Gatling",
    "JUnit/Testcontainers",
    "DDD（限界上下文、聚合）",
    "高并发与性能优化",
    "分库分表与读写分离",
    "分布式事务与幂等"
  ],
  "honors": [
    "2021 Q4 美团到店平台季度优秀工程师",
    "2023 技术分享优秀奖：微服务链路可观测性实践",
    "2024 拼多多供应链中台研发之星提名"
  ],
  "order": [
    "experience",
    "projects",
    "skills",
    "education",
    "honors"
  ]
}

exportResume(data);

export { exportResume };
