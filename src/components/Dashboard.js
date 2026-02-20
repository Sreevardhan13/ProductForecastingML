// src/components/Dashboard.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Card, Row, Col, Statistic, Typography, Spin, Alert } from 'antd';
import { ShoppingCartOutlined, DollarOutlined, StarOutlined, TagsOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { apiService } from '../services/api';

const { Title, Text } = Typography;

const Dashboard = ({ analytics, dataUploaded, onAnalyticsChange }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dashboardData, setDashboardData] = useState({
    totalProducts: 0,
    totalCategories: 0,
    averagePrice: 0,
    averageRating: 0,
    categoryDistribution: [],
    priceDistribution: [],
    ratingDistribution: [],
    datasetType: 'unknown'
  });

  // mountedRef prevents state updates after unmount
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    console.log('Dashboard useEffect - analytics:', analytics, 'dataUploaded:', dataUploaded);

    // If analytics prop is provided, prefer it (map and set), no fetch
    if (analytics) {
      console.log('Setting dashboard data from analytics prop');
      const mappedAnalytics = mapAnalyticsToDashboard(analytics);
      setDashboardData(mappedAnalytics);
      setLoading(false);
      setError(null);
      return;
    }

    // If no analytics prop OR new dataset was uploaded/switch happened, fetch from API
    // Avoid refetching repeatedly when nothing changed:
    if (!analytics) {
      fetchDashboardData();
    }
    // note: dataUploaded can be used as a trigger for a new fetch (e.g. after upload)
  }, [analytics, dataUploaded]);

  const mapAnalyticsToDashboard = (data) => ({
    totalProducts: data.total_products ?? data.totalProducts ?? 0,
    totalCategories: data.categories_count ?? data.totalCategories ?? 0,
    averagePrice: data.price_stats?.avg_sale_price ?? data.averagePrice ?? 0,
    averageRating: data.rating_stats?.avg_rating ?? data.averageRating ?? 0,
    categoryDistribution: data.categoryDistribution ?? [],
    priceDistribution: data.priceDistribution ?? [],
    ratingDistribution: data.ratingDistribution ?? [],
    datasetType: data.dataset_type ?? data.datasetType ?? 'unknown'
  });

  const fetchDashboardData = async () => {
    try {
      console.log('Fetching dashboard data from API...');
      setLoading(true);
      setError(null);

      const response = await apiService.getAnalytics();
      const data = response.data;
      console.log('Received analytics data:', data);

      const mapped = mapAnalyticsToDashboard(data);
      if (mountedRef.current) {
        setDashboardData(mapped);
        setError(null);
      }
    } catch (err) {
      // Better error message
      const msg = err?.response?.data?.message || err?.response?.data || err?.message || 'Unknown error';
      console.error('Error fetching dashboard data:', msg);
      if (mountedRef.current) setError(String(msg));
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8'];

  // Show loading state
  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Spin size="large" />
        <p>Loading dashboard data...</p>
      </div>
    );
  }

  // Show error state
  if (error) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Alert
          message="Error Loading Dashboard"
          description={error}
          type="error"
          showIcon
        />
      </div>
    );
  }

  // Show no data state
  if (!dashboardData || dashboardData.totalProducts === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Title level={2}>📊 Dashboard Overview</Title>
        <div style={{ padding: '40px' }}>
          <Title level={4} type="secondary">No Dataset Loaded</Title>
          <p>Please upload a dataset or switch to an available dataset to view analytics.</p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <Title level={2} style={{ margin: 0 }}>📊 Dashboard Overview</Title>
        {dashboardData && dashboardData.datasetType && (
          <div style={{ textAlign: 'right' }}>
            <Title level={5} type="secondary" style={{ margin: 0 }}>
              {dashboardData.datasetType.charAt(0).toUpperCase() + dashboardData.datasetType.slice(1)} Dataset
            </Title>
            <Text type="secondary">{dashboardData.totalProducts} products</Text>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Total Products"
              value={dashboardData.totalProducts}
              prefix={<ShoppingCartOutlined />}
              valueStyle={{ color: '#3f8600' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Categories"
              value={dashboardData.totalCategories}
              prefix={<TagsOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Average Price"
              value={dashboardData.averagePrice}
              prefix={<DollarOutlined />}
              precision={2}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card>
            <Statistic
              title="Average Rating"
              value={dashboardData.averageRating}
              prefix={<StarOutlined />}
              precision={2}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
      </Row>

      {/* Charts Row */}
      <Row gutter={[16, 16]}>
        {/* Category Distribution */}
        <Col xs={24} lg={12}>
          <Card title="Product Categories Distribution" style={{ height: '400px' }}>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboardData.categoryDistribution || []}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {(dashboardData.categoryDistribution || []).map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </Col>

        {/* Price Distribution */}
        <Col xs={24} lg={12}>
          <Card title="Price Range Distribution" style={{ height: '400px' }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dashboardData.priceDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="range" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#8884d8" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>

      {/* Rating Distribution */}
      <Row style={{ marginTop: '16px' }}>
        <Col span={24}>
          <Card title="Rating Distribution" style={{ height: '400px' }}>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={dashboardData.ratingDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="rating" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#82ca9d" />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;
