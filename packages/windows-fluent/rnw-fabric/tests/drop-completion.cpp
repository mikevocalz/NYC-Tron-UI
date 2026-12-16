#include "../windows/NYCTronFluentFabric/DropCompletion.h"
#include <atomic>
#include <cassert>
#include <memory>
#include <thread>

namespace {
enum class Effect { None, Move };
struct TestEvent {
  std::atomic<unsigned> notifications{0};
  bool available{true};
  const TestEvent* get() const noexcept { return this; }
  bool Notify() noexcept { ++notifications; return available; }
};
struct FailedEvent : TestEvent {
  FailedEvent() { available = false; }
};
using Completion = nyctron::desktop::DropCompletion<Effect, TestEvent>;

void ReturnedDecisionIsFinal() {
  Completion drop;
  int cancelled = 0;
  drop.BindAbandon([&] { ++cancelled; });
  drop.Complete(Effect::Move);
  drop.Complete(Effect::None);
  assert(drop.Signal()->notifications == 1);
  assert(drop.Take(true) == Effect::Move);
  drop.Abandon();
  assert(cancelled == 0);
  assert(drop.Take(true) == Effect::None);
}

void AbandonBeforeOfferReturns() {
  Completion drop;
  int cancelled = 0;
  drop.Abandon();
  drop.BindAbandon([&] {
    ++cancelled;
    // A synchronous broker rejection must not deadlock or overwrite the result.
    drop.Complete(Effect::Move);
  });
  drop.Abandon();
  assert(cancelled == 1);
  assert(!drop.Pending());
  assert(drop.Take(true) == Effect::None);
}

void TimeoutBeatsLateApproval() {
  int cancelled = 0;
  auto waiter = std::make_shared<Completion>();
  auto broker = waiter;
  waiter->BindAbandon([&] { ++cancelled; });
  assert(waiter->Take(false) == Effect::None);
  waiter.reset();
  broker->Complete(Effect::Move);
  assert(broker->Signal()->notifications == 1);
  assert(cancelled == 1);
}

void FailedSignalAbortsOffer() {
  nyctron::desktop::DropCompletion<Effect, FailedEvent> drop;
  int cancelled = 0;
  drop.BindAbandon([&] { ++cancelled; });
  drop.Complete(Effect::Move);
  assert(drop.Take(false) == Effect::None);
  assert(cancelled == 1);
}

void RaceApprovalWithTimeout() {
  for (int i = 0; i < 128; ++i) {
    Completion drop;
    std::atomic<int> cancelled{0};
    drop.BindAbandon([&] { ++cancelled; });
    std::thread approve([&] { drop.Complete(Effect::Move); });
    assert(drop.Take(false) == Effect::None);
    approve.join();
    assert(cancelled == 1);
    assert(drop.Take(true) == Effect::None);
  }
}
} // namespace

int main() {
  ReturnedDecisionIsFinal();
  AbandonBeforeOfferReturns();
  TimeoutBeatsLateApproval();
  FailedSignalAbortsOffer();
  RaceApprovalWithTimeout();
}
