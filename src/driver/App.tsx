import React from 'react';
import { useDriverStore } from './hooks/useDriverStore';
import { MobilePhoneFrame } from './components/MobilePhoneFrame';
import { DriverOnboarding } from './components/DriverOnboarding';
import { TopStatsBar } from './components/TopStatsBar';
import { SimulatedHcmcMap } from './components/SimulatedHcmcMap';
import { BottomNav } from './components/BottomNav';
import { IncomingOrderModal } from './components/IncomingOrderModal';
import { ActiveTripFlow } from './components/ActiveTripFlow';
import { EarningsTab } from './components/EarningsTab';
import { RewardsTab } from './components/RewardsTab';
import { AccountTab } from './components/AccountTab';

export const App: React.FC = () => {
  const {
    authReady,
    fbEmail,
    isAnonymousUser,
    profile,
    stats,
    acceptanceRate,
    activeTab,
    setActiveTab,
    openOrders,
    incomingOrder,
    countdownMs,
    activeTrip,
    tripStep,
    waitTimerSec,
    chatMessages,
    toast,
    syncNote,
    registerPrimaryProfile,
    toggleOnline,
    switchVehicle,
    updateActiveVehicleDetails,
    toggleAutoAccept,
    toggleService,
    simulateNewOrder,
    acceptIncomingOrder,
    declineIncomingOrder,
    advanceTripStep,
    completeTripSummary,
    cancelActiveTrip,
    sendChatMessage,
    topUpCreditWallet,
    withdrawCashWallet,
    signInAccount,
    signOutAccount,
    showToast
  } = useDriverStore();

  return (
    <MobilePhoneFrame toast={toast}>
      {!authReady && !profile ? (
        <div className="flex-1 flex items-center justify-center bg-[#F8FAFC] text-sm font-bold text-slate-500">
          Đang đồng bộ GoNow Driver...
        </div>
      ) : !profile ? (
        <DriverOnboarding
          fbEmail={fbEmail}
          isAnonymous={isAnonymousUser}
          onRegister={registerPrimaryProfile}
          onSignIn={signInAccount}
        />
      ) : activeTrip ? (
        <ActiveTripFlow
          trip={activeTrip}
          step={tripStep}
          waitTimerSec={waitTimerSec}
          vehicle={profile.activeVehicle}
          chatMessages={chatMessages}
          onAdvanceStep={() => void advanceTripStep()}
          onCompleteSummary={(rating) => void completeTripSummary(rating)}
          onCancelTrip={() => void cancelActiveTrip()}
          onSendChat={sendChatMessage}
          onToast={showToast}
        />
      ) : (
        <>
          <TopStatsBar
            todayEarnings={stats.todayEarnings}
            todayTrips={stats.todayTrips}
            acceptanceRate={acceptanceRate}
            online={profile.online}
            onToggleOnline={toggleOnline}
          />

          {activeTab === 'home' ? (
            <SimulatedHcmcMap
              online={profile.online}
              vehicle={profile.activeVehicle}
              openOrdersCount={openOrders.length}
              activeTrip={null}
              onSimulateOrder={simulateNewOrder}
            />
          ) : activeTab === 'earnings' ? (
            <EarningsTab
              stats={stats}
              onTopUpCredit={topUpCreditWallet}
              onWithdrawCash={withdrawCashWallet}
            />
          ) : activeTab === 'rewards' ? (
            <RewardsTab stats={stats} />
          ) : (
            <AccountTab
              profile={profile}
              fbEmail={fbEmail}
              isAnonymous={isAnonymousUser}
              syncNote={syncNote}
              onSwitchVehicle={(v) => switchVehicle(v)}
              onUpdateVehicleDetails={updateActiveVehicleDetails}
              onToggleAutoAccept={toggleAutoAccept}
              onToggleService={toggleService}
              onSignOut={signOutAccount}
            />
          )}

          <BottomNav activeTab={activeTab} onChangeTab={setActiveTab} />

          {incomingOrder ? (
            <IncomingOrderModal
              order={incomingOrder}
              countdownMs={countdownMs}
              autoAccept={profile.autoAccept}
              onAccept={() => void acceptIncomingOrder()}
              onDecline={() => declineIncomingOrder(false)}
            />
          ) : null}
        </>
      )}
    </MobilePhoneFrame>
  );
};

export default App;
