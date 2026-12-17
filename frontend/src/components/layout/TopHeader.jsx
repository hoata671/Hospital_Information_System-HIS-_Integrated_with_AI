import React from "react";
import { Bell, Search } from "lucide-react";

export default function TopHeader() {
  return (
    <header className="top-header">
      <div>
        <p className="header-kicker mb-1">Cổng thông tin</p>
        <h1>Cổng thông tin Bệnh nhân</h1>
      </div>

      <div className="header-search">
        <Search size={19} />
        <input
          aria-label="Tra cứu"
          placeholder="Tra cứu khoa, bác sĩ, bệnh lý..."
          type="search"
        />
      </div>

      <button aria-label="Thông báo" className="notification-button" type="button">
        <Bell size={21} />
        <span className="notification-dot" />
      </button>
    </header>
  );
}
