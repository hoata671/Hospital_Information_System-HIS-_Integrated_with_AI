const doctorsByDepartment = {
  "665000000000000000000001": [
    { value: "665000000000000000000101", label: "BS. Nguyen Minh Anh", specialization: "Noi tong quat" },
    { value: "665000000000000000000102", label: "BS. Le Hoang Nam", specialization: "Noi tong quat" },
  ],
  "665000000000000000000002": [
    { value: "665000000000000000000201", label: "BS. Tran Quoc Viet", specialization: "Tim mach" },
    { value: "665000000000000000000202", label: "BS. Pham Thu Ha", specialization: "Tim mach" },
  ],
  "665000000000000000000003": [
    { value: "665000000000000000000301", label: "BS. Dang Minh Quan", specialization: "Nhi khoa" },
    { value: "665000000000000000000302", label: "BS. Vo Thanh Tam", specialization: "Nhi khoa" },
  ],
};

export function getDoctorFallback(departmentId) {
  if (departmentId && doctorsByDepartment[departmentId]) {
    return doctorsByDepartment[departmentId];
  }
  return doctorsByDepartment["665000000000000000000001"];
}

export default doctorsByDepartment;
