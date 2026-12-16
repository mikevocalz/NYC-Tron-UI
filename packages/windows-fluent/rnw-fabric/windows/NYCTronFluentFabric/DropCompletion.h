#pragma once
#include <functional>
#include <mutex>
#include <utility>

namespace nyctron::desktop {
// The OS wait and the broker callback can finish in either order. Both own
// this object until they have stopped using its event.
template <typename Operation, typename Event>
class DropCompletion final {
 public:
  auto Signal() const noexcept { return m_signal.get(); }
  bool Pending() const noexcept {
    std::lock_guard lock(m_mutex);
    return m_phase == Phase::Waiting;
  }
  void Complete(Operation value) noexcept {
    {
      std::lock_guard lock(m_mutex);
      if (m_phase != Phase::Waiting) return;
      m_result = value; m_phase = Phase::Ready;
    }
    if (!m_signal.Notify()) Abandon();
  }
  void BindAbandon(std::function<void()> cleanup) {
    bool invoke = false;
    {
      std::lock_guard lock(m_mutex);
      if (m_phase == Phase::Abandoned) invoke = true;
      else if (m_phase != Phase::Returned) m_cleanup = std::move(cleanup);
    }
    if (invoke) Run(cleanup);
  }
  void Abandon() noexcept {
    std::function<void()> cleanup;
    {
      std::lock_guard lock(m_mutex);
      if (m_phase == Phase::Abandoned || m_phase == Phase::Returned) return;
      m_phase = Phase::Abandoned; m_result = Operation::None;
      cleanup = std::move(m_cleanup);
    }
    m_signal.Notify();
    Run(cleanup);
  }
  Operation Take(bool signaled) noexcept {
    if (!signaled) Abandon();
    std::function<void()> released;
    auto result = Operation::None;
    {
      std::lock_guard lock(m_mutex);
      if (m_phase == Phase::Ready) {
        result = m_result; m_phase = Phase::Returned; released = std::move(m_cleanup);
      }
    }
    return result;
  }
 private:
  enum class Phase { Waiting, Ready, Abandoned, Returned };
  static void Run(std::function<void()>& callback) noexcept { try { if (callback) callback(); } catch (...) {} }
  // The broker callback, cancelling thread and threadpool wait continuation
  // share only these fields. No UI/callback work runs while the mutex is held.
  Event m_signal;
  mutable std::mutex m_mutex;
  Phase m_phase{Phase::Waiting};
  Operation m_result{Operation::None};
  std::function<void()> m_cleanup;
};
} // namespace nyctron::desktop
