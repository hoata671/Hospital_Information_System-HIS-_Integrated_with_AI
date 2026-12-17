import React from "react";

export default class AdminErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {}

  render() {
    if (this.state.hasError) {
      return (
        <div className="m-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
          Co loi xay ra trong module Admin. Vui long tai lai trang.
        </div>
      );
    }
    return this.props.children;
  }
}
