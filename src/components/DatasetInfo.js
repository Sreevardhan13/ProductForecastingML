import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Typography, Alert, Spin, Row, Col, Statistic } from 'antd';
import { InfoCircleOutlined, DatabaseOutlined } from '@ant-design/icons';
import { apiService } from '../services/api';

const { Title, Text } = Typography;

const DatasetInfo = () => {
  const [datasetInfo, setDatasetInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadDatasetInfo();
  }, []);

  const loadDatasetInfo = async () => {
    try {
      setLoading(true);
      const response = await apiService.getDatasetInfo();
      setDatasetInfo(response.data);
      setError(null);
    } catch (err) {
      setError('Failed to load dataset information');
      console.error('Error loading dataset info:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center' }}>
        <Spin size="large" />
        <p>Loading dataset information...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ padding: '24px' }}>
        <Alert
          message="No Dataset Loaded"
          description="Please upload a dataset first to view information."
          type="warning"
          showIcon
        />
      </div>
    );
  }

  if (!datasetInfo) {
    return (
      <div style={{ padding: '24px' }}>
        <Alert
          message="No Dataset Information Available"
          description="Please upload a dataset to see information."
          type="info"
          showIcon
        />
      </div>
    );
  }

  const { dataset_type, total_rows, essential_columns, sample_data } = datasetInfo;

  const columns = [
    {
      title: 'Field',
      dataIndex: 'field',
      key: 'field',
      render: (text) => <Text strong>{text}</Text>
    },
    {
      title: 'Display Name',
      dataIndex: 'displayName',
      key: 'displayName'
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description'
    }
  ];

  const fieldDescriptions = {
    product: 'Product name or title',
    category: 'Main product category',
    sub_category: 'Product subcategory',
    brand: 'Brand or manufacturer name',
    sale_price: dataset_type === 'flipkart' ? 'Discounted/sale price' : 'Current sale price',
    market_price: dataset_type === 'flipkart' ? 'Original retail price' : 'Market price',
    rating: 'Customer rating (1-5 scale)',
    type: 'Product type or classification'
  };

  const dataSource = Object.entries(essential_columns).map(([key, value]) => ({
    key,
    field: key,
    displayName: value,
    description: fieldDescriptions[key] || 'Product information field'
  }));

  const sampleColumns = [
    {
      title: 'Product',
      dataIndex: 'product',
      key: 'product',
      ellipsis: true,
      width: 200
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      ellipsis: true,
      width: 150
    },
    {
      title: 'Brand',
      dataIndex: 'brand',
      key: 'brand',
      ellipsis: true,
      width: 120
    },
    {
      title: 'Sale Price',
      dataIndex: 'sale_price',
      key: 'sale_price',
      render: (price) => `₹${price}`,
      width: 100
    },
    {
      title: 'Rating',
      dataIndex: 'rating',
      key: 'rating',
      render: (rating) => (
        <Tag color={rating >= 4 ? 'green' : rating >= 3 ? 'orange' : 'red'}>
          {rating}
        </Tag>
      ),
      width: 80
    }
  ];

  return (
    <div style={{ padding: '24px' }}>
      <Title level={2} style={{ marginBottom: '24px', color: '#001529' }}>
        <DatabaseOutlined style={{ marginRight: '8px' }} />
        Dataset Information
      </Title>

      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic
              title="Dataset Type"
              value={dataset_type?.toUpperCase() || 'Unknown'}
              prefix={<Tag color="blue">{dataset_type}</Tag>}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic
              title="Total Products"
              value={total_rows}
              prefix={<DatabaseOutlined />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={8}>
          <Card>
            <Statistic
              title="Essential Fields"
              value={Object.keys(essential_columns).length}
              prefix={<InfoCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Essential Data Fields" style={{ marginBottom: '24px' }}>
        <Table
          dataSource={dataSource}
          columns={columns}
          pagination={false}
          size="small"
        />
      </Card>

      <Card title="Sample Data Preview" style={{ marginBottom: '24px' }}>
        <Alert
          message="Data Standardization"
          description={`Your ${dataset_type} dataset has been automatically standardized to show only essential fields for demand forecasting.`}
          type="info"
          showIcon
          style={{ marginBottom: '16px' }}
        />
        <Table
          dataSource={sample_data}
          columns={sampleColumns}
          pagination={{ pageSize: 5 }}
          size="small"
          scroll={{ x: 600 }}
        />
      </Card>

      <Card title="What's Hidden?" style={{ marginTop: '24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
          <div>
            <Title level={5}>🔍 Data Cleaning</Title>
            <Text type="secondary">
              We automatically clean and standardize your data, removing unnecessary columns and fixing inconsistencies.
            </Text>
          </div>
          <div>
            <Title level={5}>📊 Feature Engineering</Title>
            <Text type="secondary">
              Essential features are extracted and encoded for machine learning models.
            </Text>
          </div>
          <div>
            <Title level={5}>🎯 Focus on Forecasting</Title>
            <Text type="secondary">
              Only relevant fields for demand forecasting are displayed and used in analysis.
            </Text>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default DatasetInfo;
