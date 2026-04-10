import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonRes(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// ─── Entity Registry ───
interface EntityDef {
  category: "p2p" | "hr" | "vendor" | "finance";
  label: string;
  p2p_step?: string;
  select?: string;
  select_enriched?: string;
  select_fallback?: string;
  top: number;
  fallbacks?: string[];
  fallback_selects?: Record<string, string>;
  notes?: string;
}

const ENTITY_REGISTRY: Record<string, EntityDef> = {
  // P2P
  PurchaseOrderHeadersV2: {
    category: "p2p", label: "Bons de commande", p2p_step: "BC", top: 500,
    select: "PurchaseOrderNumber,PurchaseOrderName,OrderVendorAccountNumber,InvoiceVendorAccountNumber,PurchaseOrderStatus,RequestedDeliveryDate,CurrencyCode,dataAreaId,RequesterPersonnelNumber,AccountingDate",
    notes: "VendorName et TotalChargeAmount causent 400. Montants via PurchaseOrderLinesV2. $orderby rejeté. Pagination par $skip de 500.",
  },
  PurchaseOrderLinesV2: {
    category: "p2p", label: "Lignes de commande", top: 2000,
    select: "PurchaseOrderNumber,LineNumber,ItemNumber,LineDescription,OrderedPurchaseQuantity,PurchasePrice,LineAmount,RequestedDeliveryDate,PurchaseOrderLineStatus,DefaultFinancialDimensionDisplayValue,MainAccount",
    fallbacks: ["PurchaseOrderLines"],
  },
  VendorInvoiceHeaders: {
    category: "p2p", label: "Factures fournisseurs", p2p_step: "SF", top: 1000,
    select: "InvoiceNumber,VendorAccount,TotalInvoiceAmount,InvoiceAmount,ImportedAmount,CurrencyCode,Currency,InvoiceDate,DueDate,PurchaseOrderNumber,DocumentDate,InvoiceDescription",
    select_fallback: "InvoiceNumber,VendorAccount,InvoiceAmount,CurrencyCode,InvoiceDate,DueDate,PurchaseOrderNumber,DocumentDate",
    fallbacks: ["VendInvoiceJour", "VendorInvoiceJournalHeaders", "VendInvoiceTransBiEntities", "VendorInvoicesV2"],
    fallback_selects: {
      VendInvoiceJour: "InvoiceId,InvoiceAccount,InvoiceAmount,CurrencyCode,InvoiceDate,DueDate,PurchId,InvoiceAmountMST",
      VendorInvoiceJournalHeaders: "JournalBatchNumber,InvoiceAccount,InvoiceAmount,CurrencyCode,InvoiceDate,Description",
      VendInvoiceTransBiEntities: "InvoiceNumber,VendorAccountNumber,InvoiceAmount,CurrencyCode,InvoiceDate,DueDate,PaymentStatus",
      VendorInvoicesV2: "InvoiceNumber,VendorAccountNumber,TotalInvoiceAmount,CurrencyCode,InvoiceDate,DueDate",
    },
    notes: "VendorName peut causer 400 sur certaines instances. Montants souvent absents dans headers.",
  },
  VendorInvoiceLines: {
    category: "p2p", label: "Lignes de factures", top: 500,
    fallbacks: ["VendInvoiceTrans", "VendorInvoiceTransEntity"],
  },
  VendorPaymentJournalLines: {
    category: "p2p", label: "Paiements fournisseurs", p2p_step: "PAY", top: 2500,
    select: "JournalBatchNumber,LineNumber,AccountDisplayValue,AccountType,DebitAmount,CreditAmount,CurrencyCode,TransactionDate,TransactionText,PaymentReference,Voucher,PaymentMethodName,OffsetAccountDisplayValue,OffsetAccountType",
    select_fallback: "JournalBatchNumber,LineNumber,AccountDisplayValue,AccountType,DebitAmount,CreditAmount,CurrencyCode,TransactionDate,TransactionText,PaymentReference,Voucher,PaymentMethodName,OffsetAccountDisplayValue,OffsetAccountType,DocumentNumber,VendorName,MarkedInvoice",
    notes: "TransactionCurrencyAmount souvent vide → utiliser DebitAmount/CreditAmount. VendorName et MarkedInvoice peuvent causer 400.",
  },
  PurchaseRequisitionHeaders: {
    category: "p2p", label: "Demandes d'achat", p2p_step: "DA", top: 2000,
    select: undefined,
    select_fallback: "RequisitionNumber,RequisitionName,RequisitionStatus,DefaultAccountingDate,DefaultRequestedDate,PreparerPersonnelNumber,RequisitionPurpose,DefaultBusinessJustificationDetails,DefaultProjectId,IsPurchaseRequisitionOnHold",
    fallbacks: ["PurchReqTable"],
    notes: "ModifiedDateTime non supporté → full sync. $orderby peut échouer. Pas de montant dans headers.",
  },
  PurchaseRequisitionLines: {
    category: "p2p", label: "Lignes de demandes d'achat", top: 3000,
    select: "RequisitionNumber,LineNumber,ItemId,ItemName,RequestedQuantity,UnitPrice,LineAmount,CurrencyCode,ProcurementCategoryName",
    fallbacks: ["PurchReqLine", "PurchaseRequisitionLinesV2"],
    notes: "Montants estimés des DA. Agréger LineAmount par RequisitionNumber.",
  },
  PurchPackingSlipJour: {
    category: "p2p", label: "Bordereaux de livraison", p2p_step: "LIVR", top: 500,
    select: "PackingSlipId,PurchId,DeliveryDate,DocumentDate,Posted,InvoiceAccount,CreatedBy",
    select_fallback: "PackingSlipId,PurchId,DeliveryDate,DocumentDate",
    fallbacks: ["ProductReceiptHeaders", "PurchaseOrderReceiptsV2"],
    notes: "Champs varient selon entité. Fallbacks: ProductReceiptNumber au lieu de PackingSlipId.",
  },
  PurchaseAgreementHeaders: {
    category: "p2p", label: "Contrats cadre", top: 200,
    fallbacks: ["PurchAgreementHeader"],
  },
  // HR
  EmployeesV2: {
    category: "hr", label: "Employés", top: 500,
    select: "PersonnelNumber,Name,FirstName,LastName,PrimaryContactEmail,TitleId,EmploymentLegalEntityId,EmploymentStartDate,EmploymentEndDate,WorkerStatus",
    fallbacks: ["Workers"],
  },
  Positions: {
    category: "hr", label: "Postes", top: 1000,
    select: "PositionId,WorkerName,WorkerPersonnelNumber,DepartmentNumber,TitleId,Description,ReportsToPositionId,IsPrimaryPosition",
  },
  Departments: {
    category: "hr", label: "Départements", top: 500,
    notes: "Filtrer côté client: OperatingUnitTypes === 'OMDepartment'",
  },
  Jobs: {
    category: "hr", label: "Fonctions", top: 1000,
  },
  EmploymentDetails: {
    category: "hr", label: "Détails d'emploi", top: 1000,
    fallbacks: ["HcmEmploymentDetails", "WorkerEmploymentDetails", "Employments"],
    notes: "CDD si EmploymentEndDate < 2100-01-01. ReportsToWorker N'EXISTE PAS sur ANSUT → utiliser Positions.ReportsToPositionId",
  },
  // Vendor
  VendorsV2: {
    category: "vendor", label: "Fournisseurs", top: 1000,
    select: "VendorAccountNumber,VendorPartyName,VendorGroupId,PaymentTermsName,CurrencyCode,PrimaryContactEmail,PrimaryContactPhone,AddressCity,AddressCountryRegionId,TaxExemptNumber,VATNumber,VendorHoldStatus,DefaultPaymentMethodName,BankAccountId",
    select_fallback: "VendorAccountNumber,VendorPartyName,VendorGroupId,PaymentTermsName,CurrencyCode",
    fallbacks: ["Vendors"],
  },
  // Finance
  VendTrans: {
    category: "finance", label: "Transactions fournisseur", top: 1000,
    select: "Voucher,AccountNum,TransDate,DueDate,AmountCur,CurrencyCode,Invoice,PurchId,Closed,Txt,TransType,OffsetVoucher",
    fallbacks: ["VendorTransactions", "VendTransEntity", "VendTransOpen", "VendSettlement", "VendPaymTrans", "VendPaymTransEntity"],
    notes: "VendorTransactions peut être inaccessible (403/404)",
  },
  GeneralJournalAccountEntry: {
    category: "finance", label: "Écritures Grand Livre", top: 5,
  },
  LedgerJournalLines: {
    category: "finance", label: "Lignes journal comptable", top: 5,
  },
};

// ─── Token cache ───
let cachedToken: string | null = null;
let tokenExpiry = 0;

async function getD365Token(): Promise<string> {
  if (cachedToken && Date.now() < tokenExpiry) return cachedToken;

  const tenantId = Deno.env.get("D365_TENANT_ID")!;
  const clientId = Deno.env.get("D365_CLIENT_ID")!;
  const clientSecret = Deno.env.get("D365_CLIENT_SECRET")!;
  const baseUrl = Deno.env.get("D365_BASE_URL")!;

  const tokenUrl = `https://login.microsoftonline.com/${tenantId}/oauth2/v2.0/token`;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
    scope: `${baseUrl}/.default`,
  });

  const resp = await fetch(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`OAuth2 token error (${resp.status}): ${errText}`);
  }

  const json = await resp.json();
  cachedToken = json.access_token;
  tokenExpiry = Date.now() + (json.expires_in - 300) * 1000;
  return cachedToken!;
}

// ─── Core OData query ───
async function queryD365Raw(entity: string, options?: { top?: number; skip?: number; filter?: string; select?: string }) {
  const baseUrl = Deno.env.get("D365_BASE_URL")!;
  const token = await getD365Token();

  const params = new URLSearchParams({ "cross-company": "true" });
  if (options?.top) params.set("$top", String(options.top));
  if (options?.skip) params.set("$skip", String(options.skip));
  if (options?.filter) params.set("$filter", options.filter);
  if (options?.select) params.set("$select", options.select);

  const url = `${baseUrl}/data/${entity}?${params.toString()}`;
  const resp = await fetch(url, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      "OData-MaxVersion": "4.0",
      "OData-Version": "4.0",
    },
  });

  if (!resp.ok) {
    const errText = await resp.text();
    throw new Error(`D365 ${entity} (${resp.status}): ${errText}`);
  }

  return await resp.json();
}

// ─── Query with fallback cascade ───
async function queryD365WithFallback(
  primaryEntity: string,
  options?: { top?: number; filter?: string; select?: string }
): Promise<{ data: unknown[]; usedEntity: string }> {
  const def = ENTITY_REGISTRY[primaryEntity];
  const selectToUse = options?.select || def?.select;

  try {
    const result = await queryD365Raw(primaryEntity, { ...options, select: selectToUse });
    return { data: result.value ?? [], usedEntity: primaryEntity };
  } catch (primaryErr) {
    const errMsg = (primaryErr as Error).message;
    console.warn(`Primary entity ${primaryEntity} failed:`, errMsg);

    // If 400 and we have a select_fallback, retry with explicit $select
    if (errMsg.includes("400") && def?.select_fallback && !selectToUse) {
      try {
        console.log(`Retrying ${primaryEntity} with explicit $select fallback...`);
        const result = await queryD365Raw(primaryEntity, { ...options, select: def.select_fallback });
        return { data: result.value ?? [], usedEntity: primaryEntity };
      } catch (retryErr) {
        console.warn(`${primaryEntity} retry with $select also failed:`, (retryErr as Error).message);
      }
    }

    // If 400 and we have a select_fallback but selectToUse was already set, try without the problematic fields
    if (errMsg.includes("400") && def?.select_fallback && selectToUse) {
      try {
        console.log(`Retrying ${primaryEntity} with reduced $select fallback...`);
        const result = await queryD365Raw(primaryEntity, { ...options, select: def.select_fallback });
        return { data: result.value ?? [], usedEntity: primaryEntity };
      } catch (retryErr) {
        console.warn(`${primaryEntity} reduced $select also failed:`, (retryErr as Error).message);
      }
    }

    const fallbacks = def?.fallbacks ?? [];
    for (const fb of fallbacks) {
      try {
        const fbSelect = def?.fallback_selects?.[fb] || undefined;
        const result = await queryD365Raw(fb, { ...options, select: options?.select || fbSelect });
        console.log(`Fallback ${fb} succeeded for ${primaryEntity}`);
        return { data: result.value ?? [], usedEntity: fb };
      } catch (fbErr) {
        console.warn(`Fallback ${fb} failed:`, (fbErr as Error).message);
      }
    }

    throw new Error(`${primaryEntity} and all fallbacks failed: ${errMsg}`);
  }
}

// ─── Paginated query for entities that need $skip ───
async function queryD365Paginated(
  entity: string,
  options: { pageSize: number; filter?: string; select?: string; maxPages?: number }
): Promise<unknown[]> {
  const allData: unknown[] = [];
  const maxPages = options.maxPages ?? 20;
  
  for (let page = 0; page < maxPages; page++) {
    const skip = page * options.pageSize;
    try {
      const result = await queryD365Raw(entity, {
        top: options.pageSize,
        skip,
        filter: options.filter,
        select: options.select,
      });
      const records = result.value ?? [];
      if (records.length === 0) break;
      allData.push(...records);
      console.log(`${entity} page ${page}: ${records.length} records (total: ${allData.length})`);
      if (records.length < options.pageSize) break;
    } catch (e) {
      console.warn(`${entity} pagination failed at page ${page}:`, (e as Error).message);
      // If first page fails, try with select_fallback
      if (page === 0) {
        const def = ENTITY_REGISTRY[entity];
        if (def?.select_fallback) {
          try {
            const result = await queryD365Raw(entity, {
              top: options.pageSize,
              skip: 0,
              filter: options.filter,
              select: def.select_fallback,
            });
            const records = result.value ?? [];
            allData.push(...records);
            console.log(`${entity} fallback select page 0: ${records.length} records`);
          } catch (e2) {
            console.warn(`${entity} fallback select also failed:`, (e2 as Error).message);
          }
        }
      }
      break;
    }
  }
  
  return allData;
}

// ─── Sync logic (P2P) ───
async function handleSync() {
  const syncStart = Date.now();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Step 1: Vendor map
  let vendorMap: Record<string, string> = {};
  try {
    const { data: vendors } = await queryD365WithFallback("VendorsV2", { top: 1000 });
    for (const v of vendors as Record<string, unknown>[]) {
      const acct = (v.VendorAccountNumber || "") as string;
      const name = (v.VendorPartyName || v.VendorOrganizationName || v.Name || acct) as string;
      if (acct) vendorMap[acct] = name;
    }
    console.log(`Vendor map: ${Object.keys(vendorMap).length} vendors`);
  } catch (e) {
    console.warn("Vendor fetch failed, using account numbers:", (e as Error).message);
  }

  const SLA_TARGETS = { EB: 2, REC_DJMG: 2, REC_SAPM: 3, AFF: 2, DA: 5, BC: 7, LIVR: 14, SF: 10, PAY: 15 };

  // ─── DA Status mapping (D365 → internal) ───
  const DA_STATUS_MAP: Record<string, string> = {
    Draft: "draft",
    InReview: "submitted",
    Submitted: "submitted",
    Approved: "validated",
    Rejected: "rejected",
    Closed: "closed",
    Cancelled: "cancelled",
  };

  // Step 2: Purchase Requisitions (DA + EB enrichment)
  let daRecords: Record<string, unknown>[] = [];
  try {
    const { data: daData, usedEntity } = await queryD365WithFallback("PurchaseRequisitionHeaders", { top: 2000 });
    const rawList = daData as Record<string, unknown>[];

    if (rawList.length > 0) {
      const sampleKeys = Object.keys(rawList[0]).filter(k => !k.startsWith("@odata"));
      console.log(`DA fields discovered (${usedEntity}): ${sampleKeys.join(", ")}`);
    }

    const pick = (obj: Record<string, unknown>, ...candidates: string[]): string => {
      for (const c of candidates) {
        if (obj[c] !== undefined && obj[c] !== null && obj[c] !== "") return String(obj[c]);
      }
      return "";
    };

    daRecords = rawList.map((da, idx) => {
      const rawRef = pick(da, "RequisitionNumber", "PurchaseRequisitionId", "PurchReqId", "PurchaseRequisitionNumber");
      const reqName = pick(da, "RequisitionName", "PurchaseRequisitionName", "PurchReqName", "Name");
      const rawStatus = pick(da, "RequisitionStatus", "PurchReqStatus", "ApprovalStatus", "Status");
      const daDate = pick(da, "DefaultAccountingDate", "AccountingDate", "TransDate", "CreatedDateTime");
      const requestedDate = pick(da, "DefaultRequestedDate", "RequestedDate");
      const requester = pick(da, "PreparerPersonnelNumber", "RequesterPersonnelNumber", "Requester", "WorkerPersonnelNumber");
      const purpose = pick(da, "RequisitionPurpose");
      const justification = pick(da, "DefaultBusinessJustificationDetails");
      const projectId = pick(da, "DefaultProjectId");
      const onHold = da.IsPurchaseRequisitionOnHold;
      const dept = pick(da, "RequestingDepartment", "Department", "DepartmentNumber");

      const description = justification || reqName || purpose;
      const dDate = daDate ? daDate.substring(0, 10) : new Date().toISOString().substring(0, 10);

      const internalStatus = DA_STATUS_MAP[rawStatus] || "draft";

      // EB enrichment (custom ANSUT fields — may not exist)
      const ebNumber = pick(da, "EBNumber", "ANSUTEBNumber", "ExpressionBesoinId");
      const ebEmission = pick(da, "EBEmissionDate", "ANSUTEBEmissionDate");
      const ebRecDJMG = pick(da, "EBReceptionDJMGDate", "ANSUTReceptionDJMGDate");
      const ebRecSAPM = pick(da, "EBReceptionSAPMDate", "ANSUTReceptionSAPMDate");
      const ebAffect = pick(da, "EBAffectationDate", "ANSUTAffectationDate");
      const buyer = pick(da, "BuyerPersonnelNumber", "ANSUTBuyerCode");
      const purchType = pick(da, "PurchaseType", "ANSUTPurchaseType");

      const stepDates: Record<string, string> = { DA: dDate };
      if (ebEmission) stepDates.EB = ebEmission.substring(0, 10);
      if (ebRecDJMG) stepDates.REC_DJMG = ebRecDJMG.substring(0, 10);
      if (ebRecSAPM) stepDates.REC_SAPM = ebRecSAPM.substring(0, 10);
      if (ebAffect) stepDates.AFF = ebAffect.substring(0, 10);

      let currentStep = "DA";
      if (ebEmission && !ebRecDJMG) currentStep = "EB";
      else if (ebRecDJMG && !ebRecSAPM) currentStep = "REC_DJMG";
      else if (ebRecSAPM && !ebAffect) currentStep = "REC_SAPM";
      else if (ebAffect) currentStep = "AFF";

      let pipelineStatus = "on_track";
      if (internalStatus === "rejected" || internalStatus === "cancelled") pipelineStatus = "blocked";
      else if (internalStatus === "closed" || internalStatus === "validated") pipelineStatus = "on_track";
      else if (onHold === true || onHold === "Yes") pipelineStatus = "blocked";

      const rec: Record<string, unknown> = {
        reference: rawRef || `DA-AUTO-${idx}`,
        supplier_name: requester || "Demandeur inconnu",
        amount: 0,
        start_date: ebEmission ? ebEmission.substring(0, 10) : dDate,
        current_step: currentStep,
        status: pipelineStatus,
        step_dates: stepDates,
        sla_targets: SLA_TARGETS,
        actual_days: {},
        sla_compliance: 0,
        description,
      };

      if (ebNumber) rec.eb_number = ebNumber;
      if (ebEmission) rec.eb_emission_date = ebEmission.substring(0, 10);
      if (ebRecDJMG) rec.eb_reception_djmg_date = ebRecDJMG.substring(0, 10);
      if (ebRecSAPM) rec.eb_reception_sapm_date = ebRecSAPM.substring(0, 10);
      if (ebAffect) rec.eb_affectation_acheteur_date = ebAffect.substring(0, 10);
      if (buyer) rec.acheteur = buyer;
      if (purchType) rec.type_achat = purchType;
      const onHoldExplanation = pick(da, "OnHoldExplanation");
      const noteParts: string[] = [];
      if (projectId) noteParts.push(`Projet: ${projectId}`);
      if (onHoldExplanation) noteParts.push(`Blocage: ${onHoldExplanation}`);
      if (noteParts.length > 0) rec.notes = noteParts.join(" | ");
      rec.responsible_direction = dept;

      return rec;
    });
    console.log(`DA fetched: ${daRecords.length}`);

    // Fetch DA Lines to aggregate estimated amounts by RequisitionNumber
    if (daRecords.length > 0) {
      try {
        const { data: daLineData } = await queryD365WithFallback("PurchaseRequisitionLines", { top: 3000 });
        const daLineAmounts: Record<string, number> = {};
        for (const line of daLineData as Record<string, unknown>[]) {
          const reqNum = (line.RequisitionNumber || line.PurchReqId || "") as string;
          const lineAmt = Number(line.LineAmount || 0);
          const fallbackAmt = lineAmt || (Number(line.UnitPrice || 0) * Number(line.RequestedQuantity || 0));
          if (reqNum) {
            daLineAmounts[reqNum] = (daLineAmounts[reqNum] || 0) + fallbackAmt;
          }
        }
        console.log(`DA Lines aggregated: ${Object.keys(daLineAmounts).length} DAs with amounts`);

        // Apply amounts to DA records
        for (const rec of daRecords) {
          const ref = rec.reference as string;
          if (daLineAmounts[ref]) {
            rec.amount = Math.round(daLineAmounts[ref]);
          }
        }
      } catch (e) {
        console.warn("DA Lines fetch failed (amounts will remain 0):", (e as Error).message);
      }
    }
  } catch (e) {
    console.warn("DA fetch failed:", (e as Error).message);
  }

  // Step 3: Purchase Orders (BC) — with pagination and line amounts
  let bcRecords: Record<string, unknown>[] = [];
  try {
    // Paginated fetch of BC headers (skip increments of 500)
    const bcDef = ENTITY_REGISTRY.PurchaseOrderHeadersV2;
    const allBcData = await queryD365Paginated("PurchaseOrderHeadersV2", {
      pageSize: 500,
      filter: "AccountingDate ge 2025-01-01T00:00:00Z",
      select: bcDef.select,
    });
    console.log(`BC headers fetched (paginated): ${allBcData.length}`);

    // Fetch PO Lines with pagination to aggregate amounts by PurchaseOrderNumber
    // Previously limited to 2000 lines without pagination — missed most 2026 data
    const knownPONumbers = new Set(
      (allBcData as Record<string, unknown>[]).map(po => (po.PurchaseOrderNumber || "") as string).filter(Boolean)
    );
    let lineAmounts: Record<string, number> = {};
    try {
      const poLineDef = ENTITY_REGISTRY.PurchaseOrderLinesV2;
      const allPoLines = await queryD365Paginated("PurchaseOrderLinesV2", {
        pageSize: 2000,
        maxPages: 10, // up to 20,000 lines
        select: poLineDef.select,
      });
      let matchedCount = 0;
      for (const line of allPoLines as Record<string, unknown>[]) {
        const poNum = (line.PurchaseOrderNumber || "") as string;
        if (!poNum || !knownPONumbers.has(poNum)) continue;
        const lineAmt = Number(line.LineAmount || 0);
        if (lineAmt) {
          lineAmounts[poNum] = (lineAmounts[poNum] || 0) + lineAmt;
          matchedCount++;
        }
      }
      const coverage = knownPONumbers.size > 0
        ? Math.round((Object.keys(lineAmounts).length / knownPONumbers.size) * 100)
        : 0;
      console.log(`PO Lines paginated: ${allPoLines.length} total lines, ${matchedCount} matched, ${Object.keys(lineAmounts).length}/${knownPONumbers.size} BCs with amounts (${coverage}% coverage)`);
    } catch (e) {
      console.warn("PO Lines paginated fetch failed (amounts will be 0):", (e as Error).message);
    }

    bcRecords = (allBcData as Record<string, unknown>[]).map((po, idx) => {
      const vendorAccount = (po.OrderVendorAccountNumber || po.InvoiceVendorAccountNumber || "") as string;
      const bcDate = po.AccountingDate
        ? (po.AccountingDate as string).substring(0, 10)
        : (po.OrderCreationDateTime
          ? (po.OrderCreationDateTime as string).substring(0, 10)
          : new Date().toISOString().substring(0, 10));
      const rawRef = (po.PurchaseOrderNumber || po.PurchOrderId || "") as string;
      const stepDates: Record<string, string> = { BC: bcDate };
      
      // Amount from aggregated lines (NOT from header fields which cause 400)
      const amount = Math.round(lineAmounts[rawRef] || 0);
      
      return {
        reference: rawRef || `BC-AUTO-${idx}`,
        supplier_name: vendorMap[vendorAccount] || vendorAccount || "Fournisseur inconnu",
        amount,
        start_date: bcDate,
        current_step: "BC",
        status: "on_track",
        step_dates: stepDates,
        sla_targets: SLA_TARGETS,
        actual_days: {},
        sla_compliance: 0,
        description: (po.PurchaseOrderName || "") as string,
      };
    });
    console.log(`BC fetched: ${bcRecords.length}`);
  } catch (e) {
    console.warn("PO fetch failed:", (e as Error).message);
  }

  // Step 4: Packing Slips / Delivery (LIVR) — with line amounts aggregation
  let livrRecords: Record<string, unknown>[] = [];
  try {
    const { data: slipData, usedEntity } = await queryD365WithFallback("PurchPackingSlipJour", { top: 500 });
    console.log(`BL fetched via ${usedEntity}: ${(slipData as unknown[]).length}`);

    // Fetch BL lines to aggregate amounts by PurchId/PackingSlipId
    let blLineAmounts: Record<string, number> = {};
    try {
      const blLineEntities = ["PurchPackingSlipTrans", "ProductReceiptLines", "PurchaseOrderReceiptLinesV2", "VendPackingSlipTransEntity"];
      let blLines: Record<string, unknown>[] = [];
      for (const ent of blLineEntities) {
        try {
          const { data } = await queryD365WithFallback(ent, { top: 1000, select: "PurchId,PackingSlipId,ItemId,Qty,LineAmount,InventTransId" });
          blLines = data as Record<string, unknown>[];
          console.log(`BL lines fetched via ${ent}: ${blLines.length}`);
          break;
        } catch { continue; }
      }
      for (const line of blLines) {
        const key = (line.PurchId || line.PurchaseOrderNumber || "") as string;
        const amt = Number(line.LineAmount || 0);
        if (key) blLineAmounts[key] = (blLineAmounts[key] || 0) + amt;
      }
      console.log(`BL line amounts aggregated: ${Object.keys(blLineAmounts).length} POs`);
    } catch (e) {
      console.warn("BL lines fetch failed (amounts will be 0):", (e as Error).message);
    }

    livrRecords = (slipData as Record<string, unknown>[]).map((slip, idx) => {
      const poRef = (slip.PurchId || slip.PurchaseOrderNumber || "") as string;
      const slipRef = (slip.PackingSlipId || slip.ProductReceiptNumber || "") as string;
      const reference = poRef || (slipRef ? `LIVR-${slipRef}` : `LIVR-AUTO-${idx}`);
      const slipDate = (slip.DeliveryDate || slip.ReceiptDate || slip.DocumentDate || "") as string;
      const lDate = slipDate ? slipDate.substring(0, 10) : new Date().toISOString().substring(0, 10);
      const vendorAccount = (slip.InvoiceAccount || slip.VendorAccount || "") as string;
      const amount = Math.round(blLineAmounts[poRef] || 0);
      return {
        reference,
        supplier_name: vendorMap[vendorAccount] || vendorAccount || "Fournisseur inconnu",
        amount,
        start_date: lDate,
        current_step: "LIVR",
        status: "on_track",
        step_dates: { LIVR: lDate },
        sla_targets: SLA_TARGETS,
        actual_days: {},
        sla_compliance: 0,
      };
    });
    console.log(`LIVR fetched: ${livrRecords.length}`);
  } catch (e) {
    console.warn("Packing slip fetch failed:", (e as Error).message);
  }

  // Step 5: Invoices (SF) — with line amounts fallback
  let invoiceRecords: Record<string, unknown>[] = [];
  try {
    const { data: invData } = await queryD365WithFallback("VendorInvoiceHeaders", { top: 500 });

    // Fetch invoice lines to fill missing header amounts
    let invLineAmounts: Record<string, number> = {};
    const hasInvoicesWithoutAmount = (invData as Record<string, unknown>[]).some(
      inv => !inv.TotalInvoiceAmount && !inv.InvoiceAmount && !inv.ImportedAmount
    );
    if (hasInvoicesWithoutAmount) {
      try {
        const invLineEntities = ["VendorInvoiceLines", "VendInvoiceTrans", "VendorInvoiceTransEntity"];
        for (const ent of invLineEntities) {
          try {
            const { data: lines } = await queryD365WithFallback(ent, { top: 1000 });
            for (const line of lines as Record<string, unknown>[]) {
              const invNum = (line.InvoiceNumber || line.InvoiceId || "") as string;
              const amt = Number(line.LineAmount || line.Amount || 0);
              if (invNum) invLineAmounts[invNum] = (invLineAmounts[invNum] || 0) + amt;
            }
            console.log(`Invoice lines fetched via ${ent}: ${(lines as unknown[]).length}`);
            break;
          } catch { continue; }
        }
      } catch (e) {
        console.warn("Invoice lines fetch failed:", (e as Error).message);
      }
    }

    invoiceRecords = (invData as Record<string, unknown>[]).map((inv, idx) => {
      const vendorAccount = (inv.InvoiceVendorAccountNumber || inv.VendorAccountNumber || inv.VendorAccount || inv.InvoiceAccount || "") as string;
      const poRef = (inv.PurchaseOrderNumber || inv.PurchId || "") as string;
      const invRef = (inv.InvoiceNumber || inv.InvoiceId || "") as string;
      const reference = poRef || (invRef ? `INV-${invRef}` : `INV-AUTO-${idx}`);
      const invDate = (inv.InvoiceDate || inv.DocumentDate || "") as string;
      const sfDate = invDate ? invDate.substring(0, 10) : new Date().toISOString().substring(0, 10);
      // Header amount, fallback to aggregated line amount
      let amount = Math.round(Number(inv.TotalInvoiceAmount || inv.InvoiceAmount || inv.ImportedAmount || 0));
      if (amount === 0 && invRef) {
        amount = Math.round(invLineAmounts[invRef] || 0);
      }
      return {
        reference,
        supplier_name: vendorMap[vendorAccount] || vendorAccount || "Fournisseur inconnu",
        amount,
        start_date: sfDate,
        current_step: "SF",
        status: "on_track",
        step_dates: { SF: sfDate },
        sla_targets: SLA_TARGETS,
        actual_days: {},
        sla_compliance: 0,
      };
    });
    console.log(`Invoices fetched: ${invoiceRecords.length}`);
  } catch (e) {
    console.warn("Invoice fetch failed:", (e as Error).message);
  }

  // Step 6: Payments (PAY)
  let paymentRecords: Record<string, unknown>[] = [];
  try {
    const { data: payData } = await queryD365WithFallback("VendorPaymentJournalLines", { top: 500 });
    paymentRecords = (payData as Record<string, unknown>[]).map((pay, idx) => {
      const vendorAccount = (pay.AccountDisplayValue || pay.AccountNumber || pay.VendorAccountNumber || "") as string;
      const payRef = (pay.InvoiceId || pay.Invoice || pay.JournalBatchNumber || "") as string;
      const poRef = (pay.PurchaseOrderNumber || "") as string;
      const reference = poRef || (payRef ? `PAY-${payRef}` : `PAY-AUTO-${idx}`);
      const payDate = (pay.TransactionDate || pay.TransDate || "") as string;
      const pDate = payDate ? payDate.substring(0, 10) : new Date().toISOString().substring(0, 10);
      // CRITICAL: Use DebitAmount or CreditAmount, NOT TransactionCurrencyAmount
      const amount = Math.round(Math.abs(Number(pay.DebitAmount || 0)) || Math.abs(Number(pay.CreditAmount || 0)));
      return {
        reference,
        supplier_name: vendorMap[vendorAccount] || (pay.VendorName as string || vendorAccount) || "Fournisseur inconnu",
        amount,
        start_date: pDate,
        current_step: "PAY",
        status: "completed",
        step_dates: { PAY: pDate },
        sla_targets: SLA_TARGETS,
        actual_days: {},
        sla_compliance: 0,
      };
    });
    console.log(`Payments fetched: ${paymentRecords.length}`);
  } catch (e) {
    console.warn("Payment fetch failed:", (e as Error).message);
  }

  // Step 7: Merge & upsert
  const allRecords = [...daRecords, ...bcRecords, ...livrRecords, ...invoiceRecords, ...paymentRecords];
  const mergedMap = new Map<string, Record<string, unknown>>();
  for (const rec of allRecords) {
    const ref = rec.reference as string;
    if (mergedMap.has(ref)) {
      const existing = mergedMap.get(ref)!;
      existing.step_dates = { ...(existing.step_dates as Record<string, unknown>), ...(rec.step_dates as Record<string, unknown>) };
      const stepOrder = ["EB", "REC_DJMG", "REC_SAPM", "AFF", "DA", "BC", "LIVR", "SF", "PAY"];
      const existIdx = stepOrder.indexOf(existing.current_step as string);
      const newIdx = stepOrder.indexOf(rec.current_step as string);
      if (newIdx > existIdx) {
        existing.current_step = rec.current_step;
        existing.status = rec.status as string;
      }
      if (Number(rec.amount) > Number(existing.amount)) existing.amount = rec.amount;
    } else {
      mergedMap.set(ref, { ...rec });
    }
  }

  let synced = 0;
  const errors: string[] = [];
  let skipped = 0;
  for (const rec of mergedMap.values()) {
    if (!rec.reference || rec.reference === "") { skipped++; continue; }
    if (!rec.supplier_name) rec.supplier_name = "Fournisseur inconnu";
    const { error } = await supabase.from("p2p_timeline").upsert(rec, { onConflict: "reference" });
    if (error) {
      console.error(`Upsert failed for ${rec.reference}:`, JSON.stringify({ code: error.code, message: error.message }));
      if (errors.length < 10) errors.push(`${rec.reference}: [${error.code}] ${error.message}`);
    } else {
      synced++;
    }
  }
  if (skipped > 0) console.warn(`Skipped ${skipped} records with empty reference`);

  // Save sync history
  const durationMs = Date.now() - syncStart;
  const syncStatus = errors.length === 0 ? "success" : synced > 0 ? "partial" : "error";
  await supabase.from("d365_sync_history").insert({
    completed_at: new Date().toISOString(),
    status: syncStatus,
    synced_count: synced,
    total_count: mergedMap.size,
    bc_count: bcRecords.length,
    invoice_count: invoiceRecords.length,
    payment_count: paymentRecords.length,
    vendor_count: Object.keys(vendorMap).length,
    error_messages: errors,
    duration_ms: durationMs,
  });

  // Log to sync_schedule_log
  await supabase.from("sync_schedule_log").insert({
    sync_type: "p2p", status: syncStatus, completed_at: new Date().toISOString(),
    duration_ms: durationMs, synced_count: synced, total_count: mergedMap.size,
    error_messages: errors, triggered_by: "manual",
    details: { da: daRecords.length, bc: bcRecords.length, livr: livrRecords.length, invoices: invoiceRecords.length, payments: paymentRecords.length },
  });

  return {
    message: `Synchronisation terminée: ${synced}/${mergedMap.size} dossiers (${daRecords.length} DA, ${bcRecords.length} BC, ${livrRecords.length} LIVR, ${invoiceRecords.length} factures, ${paymentRecords.length} paiements)`,
    synced,
    total: mergedMap.size,
    details: { da: daRecords.length, bc: bcRecords.length, livr: livrRecords.length, invoices: invoiceRecords.length, payments: paymentRecords.length, vendors: Object.keys(vendorMap).length },
    errors: errors.length > 0 ? errors : undefined,
    duration_ms: durationMs,
  };
}

// ─── Sync HR logic ───
async function handleSyncHR() {
  const syncStart = Date.now();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Step 1: Fetch Departments → build dept map
  let deptMap: Record<string, string> = {};
  try {
    const { data: depts } = await queryD365WithFallback("Departments", { top: 500 });
    for (const d of depts as Record<string, unknown>[]) {
      const num = (d.DepartmentNumber || d.OMOperatingUnitNumber || "") as string;
      const name = (d.Name || d.Description || num) as string;
      if (num) deptMap[num] = name;
    }
    console.log(`Departments loaded: ${Object.keys(deptMap).length}`);
  } catch (e) {
    console.warn("Departments fetch failed:", (e as Error).message);
  }

  // Step 2: Fetch Positions → build position map
  let positionMap: Record<string, { title: string; department: string; reportsTo?: string }> = {};
  try {
    const { data: positions } = await queryD365WithFallback("Positions", { top: 1000 });
    for (const p of positions as Record<string, unknown>[]) {
      const workerNum = (p.WorkerPersonnelNumber || "") as string;
      if (workerNum) {
        const deptNum = (p.DepartmentNumber || "") as string;
        positionMap[workerNum] = {
          title: (p.Description || p.TitleId || "") as string,
          department: deptMap[deptNum] || deptNum,
          reportsTo: (p.ReportsToPositionId || "") as string,
        };
      }
    }
    console.log(`Positions loaded: ${Object.keys(positionMap).length}`);
  } catch (e) {
    console.warn("Positions fetch failed:", (e as Error).message);
  }

  // Step 3: Fetch Employees
  let employeeRecords: Record<string, unknown>[] = [];
  try {
    const { data: empData } = await queryD365WithFallback("EmployeesV2", { top: 500 });
    employeeRecords = empData as Record<string, unknown>[];
    console.log(`Employees fetched: ${employeeRecords.length}`);
  } catch (e) {
    console.warn("Employees fetch failed:", (e as Error).message);
    return { message: "Échec: impossible de récupérer les employés depuis D365", synced: 0, total: 0, error: (e as Error).message };
  }

  // Step 4: Fetch Employment Details for contract type detection
  let empDetailsMap: Record<string, { endDate?: string; legalEntity?: string }> = {};
  try {
    const { data: details } = await queryD365WithFallback("EmploymentDetails", { top: 1000 });
    for (const d of details as Record<string, unknown>[]) {
      const num = (d.PersonnelNumber || d.WorkerPersonnelNumber || "") as string;
      if (num) {
        empDetailsMap[num] = {
          endDate: (d.EmploymentEndDate || "") as string,
          legalEntity: (d.LegalEntity || d.Company || "") as string,
        };
      }
    }
    console.log(`Employment details loaded: ${Object.keys(empDetailsMap).length}`);
  } catch (e) {
    console.warn("Employment details fetch failed (non-critical):", (e as Error).message);
  }

  // Step 5: Map D365 employees → local employees table
  let synced = 0;
  let skippedTerminated = 0;
  const errors: string[] = [];
  const today = new Date().toISOString().substring(0, 10);

  for (const emp of employeeRecords) {
    const matricule = (emp.PersonnelNumber || "") as string;
    if (!matricule) continue;

    const firstName = (emp.FirstName || "") as string;
    const lastName = (emp.LastName || "") as string;
    const fullName = (emp.Name || `${firstName} ${lastName}`.trim()) as string;
    if (!fullName) continue;

    const posInfo = positionMap[matricule];
    const empDetail = empDetailsMap[matricule];
    const hireDate = (emp.EmploymentStartDate || "") as string;
    const endDate = empDetail?.endDate || (emp.EmploymentEndDate || "") as string;
    
    const workerStatus = (emp.WorkerStatus || "") as string;
    let status = "actif";
    if (workerStatus === "Terminated" || workerStatus === "Retired") {
      status = "inactif";
    } else if (endDate && endDate < "2100-01-01" && endDate < today) {
      status = "inactif";
    }

    if (status === "inactif") {
      skippedTerminated++;
      continue;
    }

    const direction = (emp.EmploymentLegalEntityId || empDetail?.legalEntity || posInfo?.department || "Non affecté") as string;

    const record: Record<string, unknown> = {
      matricule,
      full_name: fullName,
      gender: "M",
      direction,
      department: posInfo?.department || null,
      position: posInfo?.title || (emp.TitleId || null) as string | null,
      email: (emp.PrimaryContactEmail || null) as string | null,
      hire_date: hireDate ? hireDate.substring(0, 10) : null,
      status,
    };

    const { error } = await supabase
      .from("employees")
      .upsert(record, { onConflict: "matricule" });

    if (error) {
      console.error(`Employee upsert failed for ${matricule}:`, error.message);
      if (errors.length < 10) errors.push(`${matricule}: ${error.message}`);
    } else {
      synced++;
    }
  }

  const durationMs = Date.now() - syncStart;
  const hrStatus = errors.length === 0 ? "success" : synced > 0 ? "partial" : "error";

  await supabase.from("sync_schedule_log").insert({
    sync_type: "hr", status: hrStatus, completed_at: new Date().toISOString(),
    duration_ms: durationMs, synced_count: synced, total_count: employeeRecords.length,
    error_messages: errors, triggered_by: "manual",
    details: { employees: employeeRecords.length, positions: Object.keys(positionMap).length, departments: Object.keys(deptMap).length, skipped: skippedTerminated },
  });

  return {
    message: `Sync RH terminée: ${synced}/${employeeRecords.length} employés importés, ${skippedTerminated} inactifs ignorés (${Object.keys(positionMap).length} postes, ${Object.keys(deptMap).length} départements)`,
    synced,
    total: employeeRecords.length,
    details: {
      employees: employeeRecords.length,
      positions: Object.keys(positionMap).length,
      departments: Object.keys(deptMap).length,
    },
    errors: errors.length > 0 ? errors : undefined,
    duration_ms: durationMs,
  };
}

// ─── Sync Finance (from Invoices + Payments) logic ───
async function handleSyncFinance() {
  const syncStart = Date.now();
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  // Step 1: Build vendor name map
  let vendorMap: Record<string, string> = {};
  try {
    const { data: vendors } = await queryD365WithFallback("VendorsV2", { top: 1000 });
    for (const v of vendors as Record<string, unknown>[]) {
      const acct = (v.VendorAccountNumber || "") as string;
      const name = (v.VendorPartyName || v.VendorOrganizationName || v.Name || acct) as string;
      if (acct) vendorMap[acct] = name;
    }
    console.log(`Vendor map: ${Object.keys(vendorMap).length} vendors`);
  } catch (e) {
    console.warn("Vendor fetch failed:", (e as Error).message);
  }

  // Step 2: Fetch invoices as vendor transactions
  let transRecords: Record<string, unknown>[] = [];
  let invoiceCount = 0;
  let paymentCount = 0;

  // 2a: Invoices → transactions
  try {
    const { data: invData, usedEntity } = await queryD365WithFallback("VendorInvoiceHeaders", { top: 1000 });
    const invoices = invData as Record<string, unknown>[];
    invoiceCount = invoices.length;
    console.log(`Finance invoices fetched via ${usedEntity}: ${invoices.length}`);
    for (const inv of invoices) {
      const invNum = (inv.InvoiceNumber || inv.InvoiceId || "") as string;
      const vendorAccount = (inv.VendorAccount || inv.InvoiceVendorAccountNumber || inv.VendorAccountNumber || inv.InvoiceAccount || "") as string;
      if (!invNum) continue;
      transRecords.push({
        voucher: `INV-${invNum}`,
        vendor_account: vendorAccount,
        vendor_name: vendorMap[vendorAccount] || vendorAccount,
        trans_date: ((inv.InvoiceDate || inv.DocumentDate || "") as string).substring(0, 10) || null,
        due_date: ((inv.DueDate || "") as string).substring(0, 10) || null,
        amount: Math.round(Number(inv.TotalInvoiceAmount || inv.InvoiceAmount || inv.ImportedAmount || 0) * 100) / 100,
        currency_code: (inv.CurrencyCode || inv.Currency || "XOF") as string,
        invoice_ref: invNum,
        purchase_order_ref: (inv.PurchaseOrderNumber || inv.PurchId || null) as string | null,
        trans_type: "Invoice",
        is_closed: false,
        description: (inv.InvoiceDescription || inv.HeaderReference || null) as string | null,
        offset_voucher: null,
        d365_data_area: (inv.dataAreaId || null) as string | null,
      });
    }
  } catch (e) {
    console.warn("Invoice fetch for finance failed:", (e as Error).message);
  }

  // 2b: Payments → transactions
  try {
    const { data: payData, usedEntity } = await queryD365WithFallback("VendorPaymentJournalLines", { top: 1000 });
    const payments = payData as Record<string, unknown>[];
    paymentCount = payments.length;
    console.log(`Finance payments fetched via ${usedEntity}: ${payments.length}`);
    for (const pay of payments) {
      const voucher = (pay.Voucher || pay.DocumentNumber || "") as string;
      const vendorAccount = (pay.AccountDisplayValue || pay.AccountNumber || "") as string;
      if (!voucher || !vendorAccount) continue;
      if (pay.AccountType && pay.AccountType !== "Vendor" && pay.AccountType !== "Vend") continue;
      // CRITICAL: Use DebitAmount or CreditAmount, NOT TransactionCurrencyAmount
      const amount = Math.abs(Number(pay.DebitAmount || 0)) || Math.abs(Number(pay.CreditAmount || 0));
      transRecords.push({
        voucher: `PAY-${voucher}`,
        vendor_account: vendorAccount,
        vendor_name: vendorMap[vendorAccount] || (pay.VendorName as string || vendorAccount),
        trans_date: ((pay.TransactionDate || "") as string).substring(0, 10) || null,
        due_date: null,
        amount: Math.round(amount * 100) / 100,
        currency_code: (pay.CurrencyCode || "XOF") as string,
        invoice_ref: (pay.MarkedInvoice || pay.PaymentReference || null) as string | null,
        purchase_order_ref: null,
        trans_type: "Payment",
        is_closed: true,
        description: (pay.TransactionText || null) as string | null,
        offset_voucher: (pay.OffsetAccountDisplayValue || null) as string | null,
        d365_data_area: (pay.dataAreaId || null) as string | null,
      });
    }
  } catch (e) {
    console.warn("Payment fetch for finance failed:", (e as Error).message);
  }

  if (transRecords.length === 0) {
    const durationMs = Date.now() - syncStart;
    await supabase.from("sync_schedule_log").insert({
      sync_type: "finance", status: "error", completed_at: new Date().toISOString(),
      duration_ms: durationMs, synced_count: 0, total_count: 0,
      error_messages: ["Aucune facture ni paiement récupéré depuis D365"], triggered_by: "manual", details: {},
    });
    return { message: "Échec: aucune facture ni paiement récupéré depuis D365", synced: 0, total: 0 };
  }

  // Step 3: Upsert
  let synced = 0;
  const errors: string[] = [];

  for (const record of transRecords) {
    const { error } = await supabase
      .from("vendor_transactions")
      .upsert(record, { onConflict: "voucher,vendor_account" });

    if (error) {
      console.error(`VendTrans upsert failed for ${record.voucher}:`, error.message);
      if (errors.length < 10) errors.push(`${record.voucher}: ${error.message}`);
    } else {
      synced++;
    }
  }

  const durationMs = Date.now() - syncStart;
  const finStatus = errors.length === 0 ? "success" : synced > 0 ? "partial" : "error";
  const finDetails = {
    transactions: transRecords.length,
    vendors: Object.keys(vendorMap).length,
    invoices: invoiceCount,
    payments: paymentCount,
    closed: transRecords.filter(t => t.is_closed).length,
    open: transRecords.filter(t => !t.is_closed).length,
  };

  await supabase.from("sync_schedule_log").insert({
    sync_type: "finance", status: finStatus, completed_at: new Date().toISOString(),
    duration_ms: durationMs, synced_count: synced, total_count: transRecords.length,
    error_messages: errors, triggered_by: "manual", details: finDetails,
  });

  return {
    message: `Sync Finance terminée: ${synced}/${transRecords.length} transactions (${invoiceCount} factures, ${paymentCount} paiements, ${Object.keys(vendorMap).length} fournisseurs)`,
    synced,
    total: transRecords.length,
    details: finDetails,
    errors: errors.length > 0 ? errors : undefined,
    duration_ms: durationMs,
  };
}

// ─── Fetch HR Photos from D365 PersonImages ───
async function handleFetchHRPhotos() {
  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
  );

  const { data: empsWithoutPhotos, error: empErr } = await supabase
    .from("employees")
    .select("id, matricule, full_name")
    .eq("status", "actif")
    .is("photo_url", null);

  if (empErr) throw new Error(`DB query failed: ${empErr.message}`);

  const { data: empsWithLocalPhotos } = await supabase
    .from("employees")
    .select("matricule, photo_url")
    .eq("status", "actif")
    .not("photo_url", "is", null);

  const alreadyHasPhoto = new Set(
    (empsWithLocalPhotos || []).map((e: { matricule: string }) => e.matricule)
  );

  const targetEmps = (empsWithoutPhotos || []).filter(
    (e: { matricule: string }) => !alreadyHasPhoto.has(e.matricule)
  );

  console.log(`Employees needing photos: ${targetEmps.length}`);

  const entitiesToTry = ["PersonImages", "HcmPersonImage", "WorkerImages", "HcmWorkerImage"];
  let photoEntityName: string | null = null;
  let testResult: unknown[] = [];

  for (const entityName of entitiesToTry) {
    try {
      const result = await queryD365Raw(entityName, { top: 3 });
      testResult = result.value ?? [];
      photoEntityName = entityName;
      console.log(`✅ Photo entity found: ${entityName} (${testResult.length} sample records)`);
      console.log(`Sample fields: ${testResult.length > 0 ? Object.keys(testResult[0] as Record<string, unknown>).join(", ") : "empty"}`);
      break;
    } catch (e) {
      console.warn(`❌ ${entityName} not available: ${(e as Error).message.substring(0, 100)}`);
    }
  }

  if (!photoEntityName) {
    return {
      message: "Aucune entité photo accessible sur l'instance D365",
      available: false,
      tested_entities: entitiesToTry,
      employees_needing_photos: targetEmps.length,
    };
  }

  let fetched = 0;
  let uploaded = 0;
  const errors: string[] = [];
  const sampleFields = testResult.length > 0 ? Object.keys(testResult[0] as Record<string, unknown>) : [];

  const personnelField = sampleFields.find(f => 
    f.toLowerCase().includes("personnel") || f.toLowerCase().includes("worker") || f.toLowerCase().includes("person")
  ) || "PersonnelNumber";

  const imageField = sampleFields.find(f => 
    f.toLowerCase().includes("image") || f.toLowerCase().includes("photo") || f.toLowerCase().includes("thumbnail")
  ) || "Image";

  console.log(`Using fields: personnel=${personnelField}, image=${imageField}`);

  for (const emp of targetEmps) {
    try {
      const filter = `${personnelField} eq '${emp.matricule}'`;
      const result = await queryD365Raw(photoEntityName, { top: 1, filter });
      const records = result.value ?? [];

      if (records.length === 0) continue;
      fetched++;

      const photoRecord = records[0] as Record<string, unknown>;
      const imageData = photoRecord[imageField] as string;

      if (!imageData) continue;

      const binaryStr = atob(imageData);
      const bytes = new Uint8Array(binaryStr.length);
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i);
      }

      const storagePath = `${emp.id}/photo-d365.jpg`;
      const { error: uploadErr } = await supabase.storage
        .from("employee-photos")
        .upload(storagePath, bytes, { upsert: true, contentType: "image/jpeg" });

      if (uploadErr) {
        if (errors.length < 10) errors.push(`${emp.matricule}: upload failed - ${uploadErr.message}`);
        continue;
      }

      const { data: { publicUrl } } = supabase.storage
        .from("employee-photos")
        .getPublicUrl(storagePath);

      const urlWithBust = `${publicUrl}?t=${Date.now()}`;
      await supabase
        .from("employees")
        .update({ photo_url: urlWithBust })
        .eq("id", emp.id);

      uploaded++;
    } catch (e) {
      if (errors.length < 10) errors.push(`${emp.matricule}: ${(e as Error).message.substring(0, 80)}`);
    }
  }

  return {
    message: `Photos D365: ${uploaded} uploadées, ${fetched} trouvées sur ${targetEmps.length} agents sans photo`,
    available: true,
    entity_used: photoEntityName,
    sample_fields: sampleFields,
    personnel_field: personnelField,
    image_field: imageField,
    employees_needing_photos: targetEmps.length,
    photos_found: fetched,
    photos_uploaded: uploaded,
    errors: errors.length > 0 ? errors : undefined,
  };
}

// ─── Main handler ───
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, entity, top, filter, select, category } = await req.json();

    if (action === "health") {
      try {
        const token = await getD365Token();
        return jsonRes({ status: "online", tokenLength: token.length });
      } catch (e) {
        return jsonRes({ status: "offline", error: (e as Error).message });
      }
    }

    if (action === "query") {
      if (!entity || !ENTITY_REGISTRY[entity]) {
        return jsonRes({
          error: {
            code: "INVALID_ENTITY",
            message: `Entité non autorisée: ${entity}. Autorisées: ${Object.keys(ENTITY_REGISTRY).join(", ")}`,
          },
        }, 400);
      }
      const def = ENTITY_REGISTRY[entity];
      const { data, usedEntity } = await queryD365WithFallback(entity, {
        top: top ?? def.top,
        filter,
        select: select || def.select,
      });
      return jsonRes({ result: { data, count: data.length, usedEntity } });
    }

    if (action === "sync") {
      const result = await handleSync();
      return jsonRes({ result });
    }

    if (action === "sync-hr") {
      const result = await handleSyncHR();
      return jsonRes({ result });
    }

    if (action === "sync-finance") {
      const result = await handleSyncFinance();
      return jsonRes({ result });
    }

    if (action === "entities") {
      const entries = Object.entries(ENTITY_REGISTRY)
        .filter(([_, def]) => !category || def.category === category)
        .map(([name, def]) => ({
          name,
          label: def.label,
          category: def.category,
          p2p_step: def.p2p_step,
          top: def.top,
          hasFallbacks: (def.fallbacks?.length ?? 0) > 0,
          fallbackCount: def.fallbacks?.length ?? 0,
          notes: def.notes,
        }));

      const grouped: Record<string, typeof entries> = {};
      for (const e of entries) {
        if (!grouped[e.category]) grouped[e.category] = [];
        grouped[e.category].push(e);
      }

      return jsonRes({ result: { data: entries, grouped, totalEntities: entries.length } });
    }

    if (action === "fetch-hr-photos") {
      const result = await handleFetchHRPhotos();
      return jsonRes({ result });
    }

    return jsonRes({ error: { code: "INVALID_ACTION", message: "Action inconnue" } }, 400);
  } catch (e) {
    console.error("d365-api error:", e);
    return jsonRes({ error: { code: "INTERNAL", message: (e as Error).message } }, 500);
  }
});
