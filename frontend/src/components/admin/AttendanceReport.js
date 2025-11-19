import React, { useState, useEffect } from 'react';
import { adminAPI } from '../../services/api';
import { FileText, Download, Calendar, X } from 'lucide-react';
import { toast } from 'react-toastify';
import './AttendanceReport.css';

const AttendanceReport = () => {
  // PHP API base (can be overridden using REACT_APP_PHP_API_BASE in frontend/.env)
  const PHP_API_BASE = process.env.REACT_APP_PHP_API_BASE || 'http://localhost/Realtime_Mysql/get_attendance_summary_api.php';
  const [reportType, setReportType] = useState('daily');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [departments, setDepartments] = useState([]);
  const [roles, setRoles] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedEmployee, setSelectedEmployee] = useState('');
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDepartments();
    fetchRoles();
    fetchEmployees();
  }, []);

  const fetchDepartments = async () => {
    try {
      const response = await adminAPI.getDepartments();
      setDepartments(response.data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  const fetchRoles = async () => {
    try {
      const response = await adminAPI.getRoles();
      setRoles(response.data);
    } catch (error) {
      console.error('Failed to fetch roles:', error);
    }
  };

  const fetchEmployees = async () => {
    try {
      const response = await adminAPI.getEmployees();
      console.log('📋 Employees loaded:', response.data);
      
      // Map employees to ensure enroll_id is available
      const mappedEmployees = response.data.map(emp => {
        const enrollId = emp.enroll_id || emp.person_id || emp.employeeid || emp.id;
        return {
          ...emp,
          enroll_id: enrollId,
          display_id: enrollId
        };
      });
      
      console.log('📋 Mapped employees with enroll_id:', mappedEmployees);
      setEmployees(mappedEmployees);
    } catch (error) {
      console.error('Failed to fetch employees:', error);
    }
  };

  const handleShowReport = async () => {
    // Validate custom date range
    if (reportType === 'custom' && new Date(startDate) > new Date(endDate)) {
      toast.warning('Start date cannot be after end date');
      return;
    }

    setLoading(true);
    try {
      // If "All Employees" is selected
      if (!selectedEmployee || selectedEmployee === '') {
        // Fetch attendance for all employees
        // Use the PHP API directly (update PHP_API_BASE to match your hosted script path)
        const PHP_API_BASE = 'http://localhost/Realtime_Mysql/get_attendance_summary_api.php';

        const params = {
          // The provided PHP script supports `date` and `enroll_id` query params.
          date: reportType === 'daily' ? selectedDate : undefined,
        };

        console.log('📊 Fetching report for ALL employees (PHP API) with params:', params);

        const url = `${PHP_API_BASE}?${new URLSearchParams(Object.entries(params).filter(([_, v]) => v !== undefined))}`;
        console.log('🌐 PHP API URL:', url);

        const response = await fetch(url);
        const data = await response.json();
        console.log('📥 PHP API Response:', data);

        if (Array.isArray(data)) {
          setReportData({
            records: data,
            count: data.length,
            employeeName: 'All Employees',
            enrollId: 'ALL',
          });
          toast.success(`Found ${data.length} attendance records`);
        } else if (data && data.message) {
          toast.info(data.message);
          setReportData({ records: [], count: 0, employeeName: 'All Employees', enrollId: 'ALL' });
        } else {
          toast.error('Failed to fetch report from PHP API');
        }
      } else {
        // Single employee report
        const employee = employees.find(emp => emp.enroll_id === parseInt(selectedEmployee));
        
        console.log('👤 Selected employee:', employee);
        console.log('🔍 Selected enroll_id:', selectedEmployee);
        console.log('📋 All employees:', employees);
        
        if (!employee) {
          toast.error('Employee not found');
          setLoading(false);
          return;
        }

        const employeeName = employee.person_name || employee.name || 'Unknown Employee';
        const employeeId = employee.employeeid || `EMP${employee.enroll_id.toString().padStart(3, '0')}`;

        // Use the PHP API directly for single employee (note: PHP script expects `enroll_id`)
        const PHP_API_BASE = 'http://localhost/Realtime_Mysql/get_attendance_summary_api.php';

        const params = {
          enroll_id: employee.enroll_id,
          date: reportType === 'daily' ? selectedDate : undefined,
        };

        console.log('📊 Fetching report for employee via PHP API with params:', params);

        const url = `${PHP_API_BASE}?${new URLSearchParams(Object.entries(params).filter(([_, v]) => v !== undefined))}`;
        console.log('🌐 PHP API URL:', url);

        const response = await fetch(url);
        const data = await response.json();
        console.log('📥 PHP API Response:', data);

        if (Array.isArray(data)) {
          setReportData({
            records: data,
            count: data.length,
            employeeName: employeeName,
            employeeId: employeeId,
            enrollId: employee.enroll_id,
          });
          toast.success(`Found ${data.length} attendance records`);
        } else if (data && data.message) {
          toast.info(data.message);
          setReportData({ records: [], count: 0, employeeName: employeeName, enrollId: employee.enroll_id });
        } else {
          toast.error('Failed to fetch report from PHP API');
        }
      }
    } catch (error) {
      console.error('Failed to fetch report:', error);
      toast.error('Failed to fetch report from biometric system');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadPDF = async () => {
    // Validate custom date range
    if (reportType === 'custom' && new Date(startDate) > new Date(endDate)) {
      toast.warning('Start date cannot be after end date');
      return;
    }

    setLoading(true);
    try {
      let url;
      
      // Check if "All Employees" is selected
      if (!selectedEmployee || selectedEmployee === '') {
        // Download PDF for all employees
        const params = {
          reportType,
          date: reportType === 'daily' ? selectedDate : undefined,
          month: reportType === 'monthly' ? selectedMonth : undefined,
          year: reportType === 'monthly' ? new Date().getFullYear() : undefined,
          startDate: reportType === 'custom' ? startDate : undefined,
          endDate: reportType === 'custom' ? endDate : undefined,
          departmentId: selectedDepartment || undefined,
          roleId: selectedRole || undefined,
        };

        toast.info('Generating PDF report for all employees...');
        
        url = `http://localhost:5000/api/php/attendance-report-all/download?${new URLSearchParams(
          Object.entries(params).filter(([_, v]) => v !== undefined)
        )}`;
      } else {
        // Single employee PDF
        const employee = employees.find(emp => emp.enroll_id === parseInt(selectedEmployee));
        
        if (!employee) {
          toast.error('Employee not found');
          setLoading(false);
          return;
        }

        const params = {
          enrollId: employee.enroll_id,
          reportType,
          date: reportType === 'daily' ? selectedDate : undefined,
          month: reportType === 'monthly' ? selectedMonth : undefined,
          year: reportType === 'monthly' ? new Date().getFullYear() : undefined,
          startDate: reportType === 'custom' ? startDate : undefined,
          endDate: reportType === 'custom' ? endDate : undefined,
        };

        toast.info('Generating PDF report...');
        
        url = `http://localhost:5000/api/php/attendance-report/download?${new URLSearchParams(
          Object.entries(params).filter(([_, v]) => v !== undefined)
        )}`;
      }
      
      console.log('📄 Downloading PDF from:', url);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        const error = await response.json();
        toast.error(error.message || 'Failed to generate PDF');
        setLoading(false);
        return;
      }
      
      // Get the blob
      const blob = await response.blob();
      
      if (blob.size === 0) {
        toast.error('No data received from server');
        setLoading(false);
        return;
      }

      // Create download link
      const downloadUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = `attendance_report_${selectedEmployee ? 'employee' : 'all'}_${reportType}_${Date.now()}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(downloadUrl);
      
      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('Failed to download PDF:', error);
      toast.error('Failed to download PDF report. Please check console for details.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadExcel = async () => {
    // Validate if employee is selected
    if (!selectedEmployee) {
      toast.warning('Please select an employee to download the report');
      return;
    }

    try {
      const params = {
        reportType,
        date: reportType === 'daily' ? selectedDate : undefined,
        month: reportType === 'monthly' ? selectedMonth : undefined,
        departmentId: selectedDepartment || undefined,
        roleId: selectedRole || undefined,
        employeeId: selectedEmployee || undefined,
        format: 'excel'
      };

      const response = await adminAPI.downloadAttendanceReport(params);
      
      // Create blob and download
      const blob = new Blob([response.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `attendance_report_${reportType}_${Date.now()}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Failed to download Excel:', error);
      toast.error('Failed to download Excel report');
    }
  };

  const handleClearFilters = () => {
    setReportType('daily');
    setSelectedDate(new Date().toISOString().split('T')[0]);
    setSelectedMonth(new Date().toISOString().slice(0, 7));
    setStartDate(new Date().toISOString().split('T')[0]);
    setEndDate(new Date().toISOString().split('T')[0]);
    setSelectedDepartment('');
    setSelectedRole('');
    setSelectedEmployee('');
    setReportData(null);
    toast.info('Filters cleared');
  };

  const filteredEmployees = employees.filter(emp => {
    // Filter by department (handle both department_id FK and department VARCHAR)
    if (selectedDepartment) {
      const deptMatches = emp.department_id === parseInt(selectedDepartment) || 
                         emp.department === selectedDepartment ||
                         emp.departmentname === selectedDepartment;
      if (!deptMatches) return false;
    }
    
    // Filter by role (handle both role_id FK and role VARCHAR)
    if (selectedRole) {
      const roleMatches = emp.role_id === parseInt(selectedRole) || 
                         emp.role === selectedRole ||
                         emp.rolename === selectedRole;
      if (!roleMatches) return false;
    }
    
    return true;
  });

  return (
    <div className="attendance-report">
      <div className="page-header">
        <h2>
          <FileText size={24} style={{ marginRight: '10px', verticalAlign: 'middle' }} />
          Attendance Report
        </h2>
      </div>

      <div className="report-filters">
        <div className="filter-row">
          <div className="filter-group">
            <label>Select Report Type:</label>
            <select 
              value={reportType} 
              onChange={(e) => setReportType(e.target.value)}
              className="filter-select"
            >
              <option value="daily">Daily Report</option>
              <option value="monthly">Monthly Report</option>
              <option value="custom">Custom Date Range</option>
            </select>
          </div>

          {reportType === 'custom' ? (
            <>
              <div className="filter-group">
                <label>Start Date:</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="filter-input"
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
              <div className="filter-group">
                <label>End Date:</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="filter-input"
                  min={startDate}
                  max={new Date().toISOString().split('T')[0]}
                />
              </div>
            </>
          ) : (
            <div className="filter-group">
              <label>Select Date:</label>
              {reportType === 'daily' ? (
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="filter-input"
                  max={new Date().toISOString().split('T')[0]}
                />
              ) : (
                <input
                  type="month"
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(e.target.value)}
                  className="filter-input"
                  max={new Date().toISOString().slice(0, 7)}
                />
              )}
            </div>
          )}
        </div>

        <div className="filter-row filter-row-secondary">
          <div className="filter-group">
            <label>Department:</label>
            <select 
              value={selectedDepartment} 
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="filter-select"
            >
              <option value="">All Departments</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.departmentname}>{dept.departmentname}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Role:</label>
            <select 
              value={selectedRole} 
              onChange={(e) => setSelectedRole(e.target.value)}
              className="filter-select"
            >
              <option value="">All Roles</option>
              {roles.map(role => (
                <option key={role.id} value={role.rolename}>{role.rolename}</option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Select Contact:</label>
            <select 
              value={selectedEmployee} 
              onChange={(e) => setSelectedEmployee(e.target.value)}
              className="filter-select"
            >
              <option value="">All Employees</option>
              {filteredEmployees.map(emp => {
                const employeeName = emp.person_name || emp.name || 'Unknown';
                const enrollId = emp.enroll_id || emp.display_id;
                return (
                  <option key={enrollId} value={enrollId}>
                    {employeeName} (ID: {enrollId})
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        <div className="action-buttons">
          <button className="btn-download" onClick={handleDownloadPDF}>
            <Download size={18} />
            Download Pdf Report
          </button>
          <button className="btn-show-report" onClick={handleShowReport}>
            <Calendar size={18} />
            Show Report
          </button>
          <button className="btn-clear" onClick={handleClearFilters}>
            <X size={18} />
            Clear
          </button>
        </div>
      </div>

      {loading && (
        <div className="loading-spinner">Loading report...</div>
      )}

      {reportData && !loading && (
        <div className="report-display">
          <div className="report-header-info">
            <h3>Biometric Attendance Report</h3>
            <div className="report-meta">
              <span>Employee: <strong>{reportData.employeeName}</strong></span>
              <span>Employee ID: <strong>{reportData.employeeId || reportData.enrollId}</strong></span>
              <span>Report Type: <strong>{reportType === 'daily' ? 'Daily' : reportType === 'monthly' ? 'Monthly' : 'Custom Range'}</strong></span>
              <span>Total Records: <strong>{reportData.count}</strong></span>
            </div>
          </div>

          <div className="daily-report-table">
            <table>
              <thead>
                <tr>
                  {reportData.enrollId === 'ALL' && <th>Enroll ID</th>}
                  <th>Date</th>
                  <th>Day</th>
                  <th>Status</th>
                  <th>First In</th>
                  <th>Last Out</th>
                  <th>Late Status</th>
                </tr>
              </thead>
              <tbody>
                {reportData.records && reportData.records.length > 0 ? (
                  reportData.records.map((record, index) => (
                    <tr key={index}>
                      {reportData.enrollId === 'ALL' && <td>{record.enroll_id}</td>}
                      <td>{record.date ? new Date(record.date).toLocaleDateString() : 'N/A'}</td>
                      <td>{record.day || 'N/A'}</td>
                      <td>
                        <span className={`status-badge status-${record.status?.toLowerCase() || 'unknown'}`}>
                          {record.status === 'P' ? 'Present' : record.status === 'A' ? 'Absent' : record.status || 'N/A'}
                        </span>
                      </td>
                      <td>{record.first_in || 'N/A'}</td>
                      <td>{record.last_out || 'N/A'}</td>
                      <td>
                        <span className={`time-status-badge time-${record.late_status === 'Late' ? 'late' : 'on_time'}`}>
                          {record.late_status || 'On Time'}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={reportData.enrollId === 'ALL' ? '7' : '6'} className="no-data">No attendance records found</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceReport;
