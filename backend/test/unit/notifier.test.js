const { createSnsNotifier } = require('../../src/services/notifier');

function fakeClient(responses = {}) {
  const sent = [];
  return {
    sent,
    async send(command) {
      sent.push({ type: command.constructor.name, input: command.input });
      const response = responses[command.constructor.name];
      if (response instanceof Error) throw response;
      return response ?? {};
    },
  };
}

const topicArn = 'arn:aws:sns:us-east-1:123456789012:expiry-alerts';

test('subscribe creates an email subscription filtered to that user', async () => {
  const client = fakeClient({ SubscribeCommand: { SubscriptionArn: `${topicArn}:sub-1` } });
  const notifier = createSnsNotifier({ topicArn }, client);
  await expect(notifier.subscribe('user-1', 'a@example.com')).resolves.toBe(`${topicArn}:sub-1`);
  expect(client.sent[0]).toEqual({
    type: 'SubscribeCommand',
    input: {
      TopicArn: topicArn,
      Protocol: 'email',
      Endpoint: 'a@example.com',
      ReturnSubscriptionArn: true,
      Attributes: { FilterPolicy: '{"user_id":["user-1"]}' },
    },
  });
});

test('publish tags the message with the user id so only their subscription gets it', async () => {
  const client = fakeClient();
  await createSnsNotifier({ topicArn }, client).publish('user-1', 'Subject', 'Body');
  expect(client.sent[0].input).toMatchObject({
    TopicArn: topicArn,
    Subject: 'Subject',
    Message: 'Body',
    MessageAttributes: { user_id: { DataType: 'String', StringValue: 'user-1' } },
  });
});
