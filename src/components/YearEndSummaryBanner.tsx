import React, { useState, useEffect } from 'react';
import type { GameState } from '../types';
import {
  getAnnualCompensation,
  previewAnnualPerfReview,
  getVisaDisplayInfo,
  computeAnnualExpenses,
  getAnnualSpouseIncome,
} from '../utils/gameStateSelectors';
import { isOwnedHousing, getFireNetWorth, getPropertyEquity } from '../constants/gameConstants';

export interface YearEndSnapshot {
  preState: GameState;
  postState: GameState;
  prevActionMessage?: string;
  settlementMessage: string;
  isAlertYear: boolean;
}

interface YearEndSummaryBannerProps {
  snapshot: YearEndSnapshot;
}

export const YearEndSummaryBanner: React.FC<YearEndSummaryBannerProps> = ({ snapshot }) => {
  const { preState, postState, prevActionMessage, settlementMessage, isAlertYear } = snapshot;
  const [expanded, setExpanded] = useState<boolean>(isAlertYear);

  useEffect(() => {
    setExpanded(isAlertYear);
  }, [snapshot, isAlertYear]);

  const isHomeowner = isOwnedHousing(preState.housing_name);
  const perfPreview = previewAnnualPerfReview(preState);

  const tcInfo = getAnnualCompensation(preState);
  const preTaxBase = tcInfo.preTaxBase;
  const preTaxRSU = tcInfo.preTaxRSU;
  const taxAmountNum = tcInfo.taxAmount;
  const postTaxIncomeNum = tcInfo.postTaxBase;
  const rsuTaxAmountNum = tcInfo.rsuTaxAmount;

  const taxAmount = taxAmountNum.toFixed(1);
  const taxPct = Math.round(tcInfo.taxRate * 100);
  const rentalIncomeNum = preState.rental_income || 0;
  const spouseIncomeNum = getAnnualSpouseIncome(preState);

  const expenses = computeAnnualExpenses(preState);
  const housingRentNum = expenses.housingRent;
  const propertyMaintenanceNum = expenses.propertyMaintenance;
  const carExpense = expenses.car.toFixed(1);
  const livingExpense = expenses.living.toFixed(1);
  const petExpense = expenses.pet.toFixed(1);
  const childExpenseNum = expenses.child;
  const inflationFactor = expenses.inflationFactor;
  const day1CptTuitionNum = expenses.day1CptTuition;
  const inflationSurchargeNum = expenses.inflationSurcharge;
  const totalExpense = expenses.total;
  const estNetNum = postTaxIncomeNum + rentalIncomeNum + spouseIncomeNum - totalExpense;
  const isNetPositive = estNetNum >= 0;
  const passivePlusSpouse = rentalIncomeNum + spouseIncomeNum;
  const propertyEquity = getPropertyEquity(postState);
  const fireNetWorth = getFireNetWorth(postState);
  const visaInfo = getVisaDisplayInfo(postState);
  const yearNum = Math.max(1, preState.age - 17);

  return (
    <div
      data-testid="year-end-summary-banner"
      aria-live="polite"
      role="status"
      className={`mb-4 md:mb-6 rounded-2xl border backdrop-blur-xl overflow-hidden transition-all duration-300 shadow-lg animate-in fade-in slide-in-from-top-2 ${
        isAlertYear
          ? 'bg-rose-950/35 border-rose-500/45 text-zinc-100'
          : 'bg-zinc-900/80 border-emerald-500/30 text-zinc-100'
      }`}
    >
      {/* Compact header & 1-line ledger strip */}
      <div className="px-4 py-3 sm:px-5 sm:py-3.5 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isAlertYear ? 'bg-rose-400 animate-pulse' : 'bg-emerald-400'
              }`}
            />
            <span className="text-xs sm:text-sm font-extrabold tracking-tight text-zinc-100 font-mono">
              第 {yearNum} 年结算 · {preState.age} 岁
            </span>
            {perfPreview.rating && (
              <span
                className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                  perfPreview.rating === 'EE'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                    : perfPreview.rating === 'NI'
                      ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      : 'bg-sky-500/15 text-sky-300 border-sky-500/30'
                }`}
              >
                绩效 {perfPreview.rating}
                {typeof perfPreview.raise === 'number' && perfPreview.raise > 0
                  ? ` +${perfPreview.raise.toFixed(1)}w`
                  : ''}
              </span>
            )}
            <span
              className={`text-[11px] font-mono font-black tabular-nums px-2 py-0.5 rounded-full border ${
                isNetPositive
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-300 border-rose-500/40'
              }`}
            >
              {isNetPositive
                ? `净现金 +$${estNetNum.toFixed(1)}w`
                : `净现金 -$${Math.abs(estNetNum).toFixed(1)}w`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-zinc-800/90 hover:bg-zinc-700 text-zinc-200 border border-zinc-700/80 transition-colors cursor-pointer shrink-0"
          >
            {expanded ? '收起明细 ▴' : '展开账单明细 ▾'}
          </button>
        </div>

        {/* 1-line compact equation strip */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-zinc-300 tabular-nums">
          {postTaxIncomeNum > 0 && (
            <span>
              税后薪资 <strong className="text-emerald-400">+${postTaxIncomeNum.toFixed(1)}w</strong>
            </span>
          )}
          {tcInfo.postTaxRSU > 0 && (
            <span>
              RSU 归属 <strong className="text-emerald-400">+${tcInfo.postTaxRSU.toFixed(1)}w</strong>
            </span>
          )}
          {passivePlusSpouse > 0 && (
            <span>
              配偶/租金 <strong className="text-emerald-400">+${passivePlusSpouse.toFixed(1)}w</strong>
            </span>
          )}
          <span>
            房/生活 <strong className="text-rose-400">-${totalExpense.toFixed(1)}w</strong>
          </span>
          {postState.stocks !== undefined && postState.stocks > 0 && (
            <span>
              股票现值 <strong className="text-indigo-300">${postState.stocks.toFixed(1)}w</strong>
            </span>
          )}
          <span>
            FIRE 净值{' '}
            <strong className="text-teal-300">
              ${fireNetWorth.toFixed(1)}w / ${postState.win_threshold}w
            </strong>
          </span>
        </div>

        {/* Previous action & settlement feedback */}
        {(prevActionMessage || settlementMessage) && (
          <div className="pt-2 border-t border-zinc-800/70 space-y-1.5 text-xs leading-relaxed">
            {prevActionMessage && (
              <div className="text-zinc-400 whitespace-pre-line">
                <span className="font-mono font-bold text-zinc-300 mr-1">上步结果：</span>
                {prevActionMessage}
              </div>
            )}
            {settlementMessage && (
              <div
                className={`whitespace-pre-line font-medium ${
                  isAlertYear ? 'text-rose-200' : 'text-emerald-300'
                }`}
              >
                {settlementMessage}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Expandable itemized ledger */}
      {expanded && (
        <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-3 border-t border-zinc-800/80 bg-zinc-950/60 space-y-3 font-mono text-xs">
          {tcInfo.isMidYearChange && (
            <div className="px-3 py-2 rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-300 text-[11px] flex flex-wrap items-center justify-between gap-2">
              <span>年中职场变动折算 (各计半年)</span>
              <span className="font-bold tabular-nums">
                上半年 TC ${tcInfo.startTc.toFixed(1)}w + 下半年 TC ${tcInfo.endTc.toFixed(1)}w
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {preTaxBase > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">
                  {preState.job_type === 'trader'
                    ? '年度操盘收益 (Cash)'
                    : preState.job_type === 'startup_founder'
                      ? '创始人薪水/套现'
                      : '年度 Base 薪资'}
                </span>
                <span className="font-bold text-emerald-400 tabular-nums">+${preTaxBase.toFixed(1)}w</span>
              </div>
            )}

            {preTaxRSU > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">年度 RSU 归属</span>
                <span className="font-bold text-emerald-400 tabular-nums">+${preTaxRSU.toFixed(1)}w</span>
              </div>
            )}

            {(preTaxBase > 0 || preTaxRSU > 0) && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">
                  {preState.job_type === 'trader'
                    ? `资本利得税 (-${taxPct}%)`
                    : `综合预扣所得税 (-${taxPct}%)`}
                </span>
                <span className="font-bold text-rose-400 tabular-nums">
                  -${(parseFloat(taxAmount) + rsuTaxAmountNum).toFixed(1)}w
                </span>
              </div>
            )}

            {rentalIncomeNum > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-emerald-950/30 rounded-xl border border-emerald-500/30">
                <span className="text-emerald-300 font-bold">房产出租净租金</span>
                <span className="font-bold text-emerald-400 tabular-nums">+${rentalIncomeNum.toFixed(1)}w</span>
              </div>
            )}

            {spouseIncomeNum > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-emerald-950/30 rounded-xl border border-emerald-500/30">
                <span className="text-emerald-300 font-bold">双职工配偶税后收入</span>
                <span className="font-bold text-emerald-400 tabular-nums">+${spouseIncomeNum.toFixed(1)}w</span>
              </div>
            )}

            {(housingRentNum > 0 || !isHomeowner) && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400 truncate pr-2">
                  {isHomeowner
                    ? `房贷/地税 (${preState.housing_name})`
                    : `房租 (${preState.housing_name || '租房'})`}
                </span>
                <span className="font-bold text-rose-400 tabular-nums shrink-0">
                  -${housingRentNum.toFixed(1)}w
                </span>
              </div>
            )}

            {isHomeowner && propertyMaintenanceNum > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">自住房维保/HOA/储备金</span>
                <span className="font-bold text-rose-400 tabular-nums">
                  -${propertyMaintenanceNum.toFixed(1)}w
                </span>
              </div>
            )}

            <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
              <span className="text-zinc-400">车辆维保与出行</span>
              <span className="font-bold text-amber-300 tabular-nums">-${carExpense}w</span>
            </div>

            <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
              <span className="text-zinc-400">湾区基础日常生活</span>
              <span className="font-bold text-zinc-300 tabular-nums">-${livingExpense}w</span>
            </div>

            {preState.has_pet && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">{`宠物抚养 (${preState.pet_name || '宠物'})`}</span>
                <span className="font-bold text-amber-300 tabular-nums">-${petExpense}w</span>
              </div>
            )}

            {childExpenseNum > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">育儿开销</span>
                <span className="font-bold text-sky-300 tabular-nums">-${childExpenseNum.toFixed(1)}w</span>
              </div>
            )}

            {inflationSurchargeNum > 0.05 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">{`通胀附加 (×${inflationFactor.toFixed(2)})`}</span>
                <span className="font-bold text-rose-400 tabular-nums">
                  -${inflationSurchargeNum.toFixed(1)}w
                </span>
              </div>
            )}

            {day1CptTuitionNum > 0 && (
              <div className="flex justify-between items-center px-3 py-2 bg-zinc-900/80 rounded-xl border border-zinc-800/80">
                <span className="text-zinc-400">Day 1 CPT 学费</span>
                <span className="font-bold text-rose-400 tabular-nums">
                  -${day1CptTuitionNum.toFixed(1)}w
                </span>
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-zinc-800/80 flex flex-wrap justify-between gap-x-4 gap-y-1 text-[11px] text-zinc-400">
            <span>
              当前现金 <strong className="text-zinc-100 tabular-nums">${postState.cash.toFixed(1)}w</strong>
              {propertyEquity > 0 && (
                <>
                  {' '}· 房产权益 <strong className="text-teal-300 tabular-nums">${propertyEquity.toFixed(1)}w</strong>
                </>
              )}
            </span>
            <span>
              身份 <strong className="text-amber-300">{postState.visa}</strong>
              {visaInfo.bulletin && (
                <span className="text-amber-200/90 ml-2 tabular-nums">{visaInfo.bulletin.summary}</span>
              )}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
